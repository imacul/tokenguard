import { readServerEnvironment } from '../../backend/src/config/env.js';
import { fetchCoinGeckoToken } from '../../backend/src/providers/coingecko.js';
import { inspectSolanaMint } from '../../backend/src/providers/solana.js';
import { isValidSolanaAddress } from '../../backend/src/utils/solana-address.js';

interface ApiRequest { method?: string; body?: unknown; }
interface ApiResponse { status(code: number): ApiResponse; json(payload: unknown): void; }
function sendError(response: ApiResponse, status: number, code: string, message: string): void {
  response.status(status).json({ error: { code, message } });
}

const KNOWN_ISSUERS: Record<string, { name: string; context: string }> = {
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v': {
    name: 'Circle',
    context: 'This is Circle-issued native USDC on Solana. Circle operates issuer-level minting and blocklisting controls. Their presence is an issuer-centralization and freezeability consideration; it is not evidence that this wallet is compromised or that this account is currently frozen.',
  },
};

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

  const environment = readServerEnvironment();
  const observedAt = new Date().toISOString();
  try {
    // Query both token programs. Apply an optional mint filter locally so Token-2022
    // holdings are not silently omitted when the user scopes the investigation to a mint.
    const programsToQuery = TOKEN_PROGRAMS;
    const results = await Promise.all(programsToQuery.map(async (program) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const rpcResponse = await fetch(environment.solanaRpcUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'wallet-token-accounts',
            method: 'getTokenAccountsByOwner',
            params: [wallet, { programId: program.id }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
          }),
          signal: controller.signal,
        });
        if (!rpcResponse.ok) throw new Error(`Solana RPC returned HTTP ${rpcResponse.status}`);
        type WalletTokenAccountInfo = {
          mint?: string; state?: string;
          tokenAmount?: { amount?: string; decimals?: number; uiAmountString?: string };
          delegate?: string | null; delegatedAmount?: { uiAmountString?: string } | null;
          closeAuthority?: string | null;
        };
        type WalletRpcPayload = {
          result?: { value?: Array<{ pubkey: string; account?: { data?: { program?: string; parsed?: { info?: WalletTokenAccountInfo } } } }> };
          error?: { message?: string };
        };
        const payload = await rpcResponse.json() as WalletRpcPayload;
        if (payload.error) throw new Error(payload.error.message ?? 'Solana RPC request failed');
        return (payload.result?.value ?? []).map((entry) => {
          const info = entry.account?.data?.parsed?.info ?? {};
          return {
            tokenAccount: entry.pubkey, mint: info.mint ?? null,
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
      } finally { clearTimeout(timeout); }
    }));

    const accounts = results.flat().filter((account) => !mint || account.mint === mint);
    const findings = accounts.flatMap((account) => {
      const items: Array<{ severity: 'warning'; code: string; message: string; tokenAccount: string; mint: string | null }> = [];
      if (account.state === 'frozen') items.push({ severity: 'warning', code: 'FROZEN_ACCOUNT', message: 'This token account is frozen and cannot transfer tokens until thawed.', tokenAccount: account.tokenAccount, mint: account.mint });
      if (account.delegate) items.push({ severity: 'warning', code: 'DELEGATE_PRESENT', message: 'A delegate is authorized on this token account. Review the delegated authority and allowance.', tokenAccount: account.tokenAccount, mint: account.mint });
      if (account.closeAuthority) items.push({ severity: 'warning', code: 'CLOSE_AUTHORITY_PRESENT', message: 'A separate close authority is set on this token account.', tokenAccount: account.tokenAccount, mint: account.mint });
      return items;
    });

    const mints = [...new Set(accounts.map((account) => account.mint).filter((value): value is string => Boolean(value)))];
    const tokenEvidence = await Promise.all(mints.map(async (assetMint) => {
      try {
        const solana = await inspectSolanaMint(assetMint, environment.solanaRpcUrl);
        const market = await fetchCoinGeckoToken(assetMint, environment.coingeckoApiKey).catch(() => null);
        const issuer = KNOWN_ISSUERS[assetMint] ?? null;
        const warnings: string[] = [];
        if (issuer) {
          // Recognized issuer controls are explained in the issuer context panel; avoid duplicating the same warning.
        } else {
          if (solana.mintAuthority) warnings.push('An active mint authority can authorize additional token supply.');
          if (solana.freezeAuthority) warnings.push('An active freeze authority can freeze token accounts.');
        }
        return {
          mint: assetMint, status: 'available' as const,
          tokenProgram: solana.ownerProgram, decimals: solana.decimals,
          mintAuthority: solana.mintAuthority, freezeAuthority: solana.freezeAuthority,
          issuerName: issuer?.name ?? null, issuerContext: issuer?.context ?? null,
          name: market?.name ?? null, symbol: market?.symbol ?? null,
          priceUsd: market?.priceUsd ?? null, marketCapUsd: market?.marketCapUsd ?? null,
          liquidityUsd: market?.liquidityUsd ?? null, marketObservedAt: market?.observedAt ?? null,
          marketWarnings: market?.dataWarnings ?? [],
          source: 'Solana RPC mint inspection',
          observedAt: solana.observedAt, warnings,
        };
      } catch (error) {
        return {
          mint: assetMint, status: 'unavailable' as const,
          name: null, symbol: null, tokenProgram: null, decimals: null,
          mintAuthority: null, freezeAuthority: null, issuerName: null, issuerContext: null, priceUsd: null,
          marketCapUsd: null, liquidityUsd: null, marketObservedAt: null,
          marketWarnings: [],
          error: error instanceof Error ? error.message : 'Token evidence could not be retrieved.',
          source: 'Solana RPC mint inspection', observedAt: new Date().toISOString(), warnings: [],
        };
      }
    }));

    const hasAssetEvidenceGap = tokenEvidence.some((asset) => asset.status === 'unavailable');
    const hasPermissionWarnings = findings.length > 0 || tokenEvidence.some((asset) => asset.status === 'available' && !asset.issuerName && (asset.mintAuthority || asset.freezeAuthority));
    const hasKnownIssuerControls = tokenEvidence.some((asset) => asset.status === 'available' && Boolean(asset.issuerName) && (asset.mintAuthority || asset.freezeAuthority));
    const assessment = hasPermissionWarnings
      ? { level: 'elevated' as const, headline: 'Permissions or account warnings found', summary: 'At least one inspected token or token account has an active permission or account condition that deserves review. This is a risk signal, not proof of malicious activity.' }
      : hasAssetEvidenceGap || tokenEvidence.length === 0
        ? { level: 'insufficient_evidence' as const, headline: 'Insufficient evidence', summary: 'The wallet holdings were returned, but one or more token mints could not be fully inspected, or no token mint was available to assess. Do not treat missing evidence as a clean result.' }
        : { level: 'lower_observed_risk' as const, headline: hasKnownIssuerControls ? 'No flagged wallet-account issue; issuer controls present' : 'No flagged permission issue in checks performed', summary: hasKnownIssuerControls ? 'No frozen state, delegate, or separate close authority was detected in the returned wallet accounts. A recognized token issuer has active mint or freeze controls; these create issuer-level centralization and freezeability considerations, explained with the asset, but do not by themselves indicate a compromised wallet.' : 'The inspected token mints had no active mint or freeze authority, and the returned token accounts had no frozen state, delegate, or separate close authority. This is limited evidence, not a guarantee that the wallet or assets are safe.' };

    response.status(200).json({
      id: crypto.randomUUID(), wallet, network: 'solana-mainnet', filterMint: mint,
      observedAt, accountCount: accounts.length, displayedAccountCount: Math.min(accounts.length, 100),
      accounts: accounts.slice(0, 100), findings, tokenEvidence, assessment,
      coverage: {
        checked: ['Token-account balances and states returned by Solana RPC', 'Frozen status, delegate and close authority for returned accounts', 'On-chain mint and freeze authority status for each distinct detected token mint', ...(tokenEvidence.some((asset) => asset.issuerName === 'Circle') ? ['Recognized issuer identity for canonical native USDC on Solana (limited exact-mint registry)'] : []), 'Token identity and market context when indexed by CoinGecko'],
        notChecked: ['Native SOL balance and account rent', 'Complete historical transaction activity', 'USDC reserve backing, redemption conditions, and current issuer policy or blocklist status', 'Destination-address risk before a future transfer', 'All Token-2022 extensions and every possible program-specific risk'],
      },
      limitations: [
        'This is a snapshot of token accounts returned by the connected Solana RPC; it is not a complete wallet audit.',
        'A public address does not identify its owner, and this report does not infer identity.',
        'Market data is third-party context and may be missing, delayed or incomplete.',
        'Native SOL is not included in this token-account balance list.',
        'Accounts beyond the first 100 are included in the total count but not displayed.',
      ],
      sources: [{ name: 'Solana RPC getTokenAccountsByOwner and mint inspection', observedAt }, { name: 'CoinGecko / GeckoTerminal Onchain API when available', observedAt }],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Wallet investigation failed.';
    sendError(response, 502, 'WALLET_INVESTIGATION_FAILED', message);
  }
}
