const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022_PROGRAM_ID = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const PUBLIC_SOLANA_RPC = 'https://api.mainnet-beta.solana.com';

export interface SolanaMintEvidence {
  mint: string;
  ownerProgram: 'spl-token' | 'token-2022';
  decimals: number;
  supply: string;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  largestTokenAccounts: Array<{ address: string; amount: string; percentage: number | null }>;
  largestAccountsSharePct: number | null;
  largestAccountsStatus: 'available' | 'unavailable';
  largestAccountsError: string | null;
  largestAccountsSource: string;
  observedAt: string;
  source: string;
}

interface RpcEnvelope<T> {
  result?: T;
  error?: { message?: string };
}

async function rpc<T>(url: string, method: string, params: unknown[]): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: method, method, params }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Solana RPC returned HTTP ${response.status}`);
    const payload = (await response.json()) as RpcEnvelope<T>;
    if (payload.error) throw new Error(payload.error.message ?? 'Solana RPC request failed');
    if (payload.result === undefined) throw new Error('Solana RPC returned an empty result');
    return payload.result;
  } finally {
    clearTimeout(timeout);
  }
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function readU32LE(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, true);
}

function encodeBase58(bytes: Uint8Array): string {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let value = 0n;
  for (const byte of bytes) value = value * 256n + BigInt(byte);
  let encoded = '';
  while (value > 0n) {
    const remainder = Number(value % 58n);
    encoded = alphabet[remainder] + encoded;
    value /= 58n;
  }
  let leadingZeroes = 0;
  while (leadingZeroes < bytes.length && bytes[leadingZeroes] === 0) leadingZeroes++;
  return '1'.repeat(leadingZeroes) + (encoded || (leadingZeroes === bytes.length ? '' : '1'));
}

function readOptionalPubkey(bytes: Uint8Array, optionOffset: number, keyOffset: number): string | null {
  return readU32LE(bytes, optionOffset) === 0
    ? null
    : encodeBase58(bytes.slice(keyOffset, keyOffset + 32));
}

async function fetchLargestAccounts(mint: string, supply: bigint, rpcUrl: string) {
  const result = await rpc<{ value: Array<{ address: string; amount: string }> }>(
    rpcUrl,
    'getTokenLargestAccounts',
    [mint, { commitment: 'confirmed' }],
  );
  const accounts = result.value.map((item) => {
    const amount = BigInt(item.amount);
    return {
      address: item.address,
      amount: item.amount,
      percentage: supply > 0n ? Number((amount * 1000000n) / supply) / 10000 : null,
    };
  });
  const total = result.value.reduce((sum, item) => sum + BigInt(item.amount), 0n);
  return {
    accounts,
    sharePct: supply > 0n ? Number((total * 1000000n) / supply) / 10000 : null,
  };
}

export async function inspectSolanaMint(
  mint: string,
  rpcUrl: string,
): Promise<SolanaMintEvidence> {
  const account = await rpc<{
    value: { owner: string; data: [string, string] } | null;
  }>(rpcUrl, 'getAccountInfo', [mint, { encoding: 'base64', commitment: 'confirmed' }]);

  if (!account.value) {
    throw Object.assign(new Error('No Solana account exists at this address.'), { code: 'NOT_FOUND' });
  }

  const owner = account.value.owner;
  if (owner !== TOKEN_PROGRAM_ID && owner !== TOKEN_2022_PROGRAM_ID) {
    throw Object.assign(new Error('This account is not owned by a supported Solana token program.'), {
      code: 'UNSUPPORTED_TOKEN',
    });
  }

  const data = decodeBase64(account.value.data[0]);
  if (data.length < 82) {
    throw Object.assign(new Error('The account data is too short to be a valid token mint.'), {
      code: 'UNSUPPORTED_TOKEN',
    });
  }
  if (data[45] !== 1) {
    throw Object.assign(new Error('This token mint account is not initialized.'), {
      code: 'UNSUPPORTED_TOKEN',
    });
  }

  const supplyResult = await rpc<{ value: { amount: string } }>(rpcUrl, 'getTokenSupply', [mint]);
  const supply = BigInt(supplyResult.value.amount);
  let largestTokenAccounts: SolanaMintEvidence['largestTokenAccounts'] = [];
  let largestAccountsSharePct: number | null = null;
  let largestAccountsStatus: SolanaMintEvidence['largestAccountsStatus'] = 'unavailable';
  let largestAccountsError: string | null = null;
  let largestAccountsSource = (() => { try { return new URL(rpcUrl).hostname; } catch { return 'Configured Solana RPC'; } })();

  try {
    let largest;
    try {
      largest = await fetchLargestAccounts(mint, supply, rpcUrl);
    } catch (primaryError) {
      const primaryMessage = primaryError instanceof Error ? primaryError.message : 'Primary RPC failed.';
      // Helius has returned a malformed "10,000,000 pubkeys" error for this standard
      // one-mint request. Retry this single read-only method against Solana's public RPC.
      if (!/10000000 pubkeys|10,000,000 pubkeys|HTTP 429/i.test(primaryMessage)) throw primaryError;
      largestAccountsSource = 'Solana public RPC fallback attempted';
      largest = await fetchLargestAccounts(mint, supply, PUBLIC_SOLANA_RPC);
      largestAccountsSource = 'Solana public RPC';
    }
    largestTokenAccounts = largest.accounts;
    largestAccountsSharePct = largest.sharePct;
    largestAccountsStatus = 'available';
  } catch (error) {
    largestAccountsError = error instanceof Error ? error.message : 'Largest token accounts are unavailable.';
  }

  return {
    mint,
    ownerProgram: owner === TOKEN_PROGRAM_ID ? 'spl-token' : 'token-2022',
    decimals: data[44],
    supply: supply.toString(),
    mintAuthority: readOptionalPubkey(data, 0, 4),
    freezeAuthority: readOptionalPubkey(data, 46, 50),
    largestTokenAccounts,
    largestAccountsSharePct,
    largestAccountsStatus,
    largestAccountsError,
    largestAccountsSource,
    observedAt: new Date().toISOString(),
    source: (() => { try { return new URL(rpcUrl).hostname; } catch { return 'Configured Solana RPC'; } })(),
  };
}
