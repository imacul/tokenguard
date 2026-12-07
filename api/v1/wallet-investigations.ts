import { readServerEnvironment } from '../../backend/src/config/env';
import { isValidSolanaAddress } from '../../backend/src/utils/solana-address';

interface ApiRequest { method?: string; body?: unknown; }
interface ApiResponse { status(code: number): ApiResponse; json(payload: unknown): void; }

function sendError(response: ApiResponse, status: number, code: string, message: string): void {
  response.status(status).json({ error: { code, message } });
}

const TOKEN_PROGRAMS = [
  { id: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', name: 'SPL Token' },
  { id: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', name: 'Token-2022' },
];

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  if (request.method !== 'POST') {
    sendError(response, 405, 'METHOD_NOT_ALLOWED', 'Use POST for this endpoint.');
    return;
  }

  const body = request.body as { wallet?: unknown; mint?: unknown } | undefined;
  const wallet = typeof body?.wallet === 'string' ? body.wallet.trim() : '';
  const mint = typeof body?.mint === 'string' && body.mint.trim() ? body.mint.trim() : null;
  if (!isValidSolanaAddress(wallet)) {
    sendError(response, 400, 'INVALID_WALLET', 'Enter a valid Solana wallet address.');
    return;
  }
  if (mint && !isValidSolanaAddress(mint)) {
    sendError(response, 400, 'INVALID_MINT', 'The optional token mint address is not valid.');
    return;
  }

  const rpcUrl = readServerEnvironment().solanaRpcUrl;
  const observedAt = new Date().toISOString();

  try {
    const programsToQuery = mint ? [TOKEN_PROGRAMS[0]] : TOKEN_PROGRAMS;
    const results = await Promise.all(programsToQuery.map(async (program) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const rpcResponse = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'wallet-token-accounts',
            method: 'getTokenAccountsByOwner',
            params: [wallet, mint ? { mint } : { programId: program.id }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
          }),
          signal: controller.signal,
        });
        if (!rpcResponse.ok) throw new Error(`Solana RPC returned HTTP ${rpcResponse.status}`);
        type WalletTokenAccountInfo = {
          mint?: string;
          owner?: string;
          state?: string;
          tokenAmount?: { amount?: string; decimals?: number; uiAmountString?: string };
          delegate?: string | null;
          delegatedAmount?: { uiAmountString?: string } | null;
          closeAuthority?: string | null;
        };
        type WalletRpcPayload = {
          result?: {
            value?: Array<{
              pubkey: string;
              account?: {
                data?: {
                  program?: string;
                  parsed?: { info?: WalletTokenAccountInfo };
                };
              };
            }>;
          };
          error?: { message?: string };
        };
        const payload = await rpcResponse.json() as WalletRpcPayload;
        if (payload.error) throw new Error(payload.error.message ?? 'Solana RPC request failed');
        return (payload.result?.value ?? []).map((entry) => {
          const info = entry.account?.data?.parsed?.info ?? {};
          return {
            tokenAccount: entry.pubkey,
            mint: info.mint ?? null,
            tokenProgram: entry.account?.data?.program === 'spl-token-2022' ? 'Token-2022' : program.name,
            balance: info.tokenAmount?.uiAmountString ?? null,
            rawAmount: info.tokenAmount?.amount ?? null,
            decimals: info.tokenAmount?.decimals ?? null,
            state: info.state ?? 'unknown',
            delegate: info.delegate ?? null,
            delegatedAmount: info.delegatedAmount?.uiAmountString ?? null,
            closeAuthority: info.closeAuthority ?? null,
          };
        });
      } finally {
        clearTimeout(timeout);
      }
    }));

    const accounts = results.flat();
    const findings = accounts.flatMap((account) => {
      const items: Array<{ severity: 'warning'; code: string; message: string; tokenAccount: string; mint: string | null }> = [];
      if (account.state === 'frozen') items.push({ severity: 'warning', code: 'FROZEN_ACCOUNT', message: 'This token account is currently frozen and cannot transfer tokens until thawed.', tokenAccount: account.tokenAccount, mint: account.mint });
      if (account.delegate) items.push({ severity: 'warning', code: 'DELEGATE_PRESENT', message: 'A delegate is authorized on this token account. Review the delegated authority and allowance.', tokenAccount: account.tokenAccount, mint: account.mint });
      if (account.closeAuthority) items.push({ severity: 'warning', code: 'CLOSE_AUTHORITY_PRESENT', message: 'A separate close authority is set on this token account.', tokenAccount: account.tokenAccount, mint: account.mint });
      return items;
    });

    response.status(200).json({
      id: crypto.randomUUID(),
      wallet,
      network: 'solana-mainnet',
      filterMint: mint,
      observedAt,
      accountCount: accounts.length,
      displayedAccountCount: Math.min(accounts.length, 100),
      accounts: accounts.slice(0, 100),
      findings,
      limitations: [
        'This report only inspects token accounts returned by the connected Solana RPC at this snapshot.',
        'It does not identify the wallet owner or prove that an address is malicious.',
        'It does not inspect every historical transaction, token issuer, off-chain reserve, or destination address.',
        'Accounts beyond the first 100 are included in the total count but not displayed.',
      ],
      sources: [{ name: 'Solana RPC getTokenAccountsByOwner', observedAt }],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Wallet investigation failed.';
    sendError(response, 502, 'WALLET_INVESTIGATION_FAILED', message);
  }
}
