import { readServerEnvironment } from '../../backend/src/config/env';
import { fetchCoinGeckoToken } from '../../backend/src/providers/coingecko';
import { inspectSolanaMint } from '../../backend/src/providers/solana';
import { isValidSolanaAddress } from '../../backend/src/utils/solana-address';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: unknown): void;
}

function sendError(response: ApiResponse, status: number, code: string, message: string): void {
  response.status(status).json({ error: { code, message } });
}

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  if (request.method !== 'POST') {
    sendError(response, 405, 'METHOD_NOT_ALLOWED', 'Use POST for this endpoint.');
    return;
  }

  const body = request.body as { mint?: unknown } | undefined;
  const mint = typeof body?.mint === 'string' ? body.mint.trim() : '';
  if (!isValidSolanaAddress(mint)) {
    sendError(response, 400, 'INVALID_ADDRESS', 'Enter a valid Solana public key.');
    return;
  }

  const environment = readServerEnvironment();

  try {
    const solana = await inspectSolanaMint(mint, environment.solanaRpcUrl);
    const marketResult = await fetchCoinGeckoToken(mint, environment.coingeckoApiKey)
      .then((data) => ({ status: 'available' as const, data }))
      .catch((error: unknown) => ({
        status: 'unavailable' as const,
        message: error instanceof Error ? error.message : 'CoinGecko data is unavailable.',
      }));

    const findings = [
      {
        id: 'mint-authority',
        severity: solana.mintAuthority ? 'warning' : 'no_issue',
        title: solana.mintAuthority ? 'Mint authority is active' : 'Mint authority is disabled',
        explanation: solana.mintAuthority
          ? 'This address can authorize the creation of additional tokens. That may allow supply to increase.'
          : 'The mint account has no active mint authority, so additional tokens cannot be minted through this authority.',
        evidence: { mintAuthority: solana.mintAuthority },
        source: 'Solana RPC getAccountInfo',
        observedAt: solana.observedAt,
      },
      {
        id: 'freeze-authority',
        severity: solana.freezeAuthority ? 'warning' : 'no_issue',
        title: solana.freezeAuthority ? 'Freeze authority is active' : 'Freeze authority is disabled',
        explanation: solana.freezeAuthority
          ? 'This address can freeze token accounts, restricting transfers from affected accounts.'
          : 'The mint account has no active freeze authority.',
        evidence: { freezeAuthority: solana.freezeAuthority },
        source: 'Solana RPC getAccountInfo',
        observedAt: solana.observedAt,
      },
      {
        id: 'largest-accounts',
        severity: 'unknown',
        title: solana.largestAccountsStatus === 'available' ? 'Largest token accounts inspected' : 'Holder concentration unavailable',
        explanation: solana.largestAccountsStatus === 'available'
          ? 'The RPC returns the largest token accounts, not a complete list of unique holders. One wallet may control multiple token accounts, and pool accounts may affect concentration.'
          : 'The RPC provider did not return largest-token-account data. Holder concentration has not been assessed; this is not evidence of low or high concentration.',
        evidence: {
          status: solana.largestAccountsStatus,
          largestAccounts: solana.largestAccountsStatus === 'available' ? solana.largestTokenAccounts : null,
          combinedSharePct: solana.largestAccountsStatus === 'available' ? solana.largestAccountsSharePct : null,
          unavailableReason: solana.largestAccountsError,
        },
        source: 'Solana RPC getTokenLargestAccounts + getTokenSupply',
        observedAt: solana.observedAt,
      },
    ];

    const market = marketResult.status === 'available' ? marketResult.data : null;
    response.status(200).json({
      id: crypto.randomUUID(),
      mint,
      network: 'solana',
      status: market && solana.largestAccountsStatus === 'available' ? 'complete' : 'partial',
      generatedAt: new Date().toISOString(),
      token: {
        name: market?.name ?? null,
        symbol: market?.symbol ?? null,
        decimals: solana.decimals,
        supplyBaseUnits: solana.supply,
        tokenProgram: solana.ownerProgram,
      },
      authorities: {
        mint: solana.mintAuthority,
        freeze: solana.freezeAuthority,
      },
      market: market
        ? {
            status: 'available',
            priceUsd: market.priceUsd,
            marketCapUsd: market.marketCapUsd,
            fullyDilutedValuationUsd: market.fdvUsd,
            volume24hUsd: market.volume24hUsd,
            priceChange24hPct: market.priceChange24hPct,
            topPoolLiquidityUsd: market.liquidityUsd,
            topPoolAddress: market.poolAddress,
            dataWarnings: market.dataWarnings,
            source: market.source,
            observedAt: market.observedAt,
          }
        : {
            status: 'unavailable',
            reason: marketResult.status === 'unavailable' ? marketResult.message : 'Unavailable',
          },
      holderAccounts: {
        status: solana.largestAccountsStatus,
        coverage: 'largest_token_accounts_only',
        largestAccounts: solana.largestAccountsStatus === 'available' ? solana.largestTokenAccounts : null,
        combinedSharePct: solana.largestAccountsStatus === 'available' ? solana.largestAccountsSharePct : null,
        reason: solana.largestAccountsError,
        warning: 'This is not a complete unique-holder distribution.',
        source: solana.largestAccountsSource,
        observedAt: solana.observedAt,
      },
      findings,
      sources: [
        { name: 'Solana RPC', observedAt: solana.observedAt },
        ...(solana.largestAccountsSource !== environment.solanaRpcUrl
          ? [{ name: 'Solana public RPC (largest accounts fallback)', observedAt: solana.observedAt }]
          : []),
        ...(market ? [{ name: market.source, observedAt: market.observedAt }] : []),
      ],
    });
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : 'INVESTIGATION_FAILED';
    const message = error instanceof Error ? error.message : 'The investigation could not be completed.';
    const status = code === 'NOT_FOUND' ? 404 : code === 'UNSUPPORTED_TOKEN' ? 422 : 502;
    sendError(response, status, code, message);
  }
}
