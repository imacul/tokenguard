import { AURORA_MINT, DEMO_REPORTS, isValidSolanaMintFormat } from '../data/mockTokens';
import type { InvestigationErrorKind, TokenReport } from '../types/tokenguard';

export type InvestigationResult =
  | { ok: true; report: TokenReport }
  | { ok: false; error: InvestigationErrorKind; mint: string; partialReport?: TokenReport };

function buildSyntheticReport(mint: string): TokenReport {
  const base = DEMO_REPORTS[AURORA_MINT];
  const seed = mint.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const isClean = seed % 3 === 0;

  return {
    ...base,
    id: `custom-${mint.slice(0, 8)}`,
    mint,
    name: `Solana Mint ${mint.slice(0, 4)}…${mint.slice(-4)}`,
    symbol: mint.slice(0, 4).toUpperCase(),
    classification: isClean ? 'no_issue' : 'warning',
    verdictHeadline: isClean ? 'No Issue Detected' : 'Warning',
    verdictSummary: isClean
      ? 'No issue was detected in this illustrative preview. Mint and freeze authorities appear disabled. Connect the backend API for live Solana RPC + CoinGecko verification.'
      : 'Illustrative preview generated for this mint format. Top-holder concentration and pool depth should be verified against live RPC & DEX data once the backend is connected.',
    snapshotUtc: new Date().toISOString(),
    isIllustrative: true,
    keySignal: isClean ? 'Authorities revoked' : 'Top 10 hold 42.8%',
  };
}

/**
 * Frontend investigation service.
 * When a backend is attached via VITE_API_BASE_URL, this will call `/api/investigate`.
 * In frontend-only preview mode, it validates mint format and resolves demo/error states.
 */
export async function investigateToken(rawInput: string): Promise<InvestigationResult> {
  const trimmed = rawInput.trim();

  // Explicit demo state triggers for frontend QA
  if (trimmed === 'demo:unsupported') {
    return {
      ok: false,
      error: 'unsupported_token',
      mint: '11111111111111111111111111111111',
    };
  }
  if (trimmed === 'demo:not-found') {
    return {
      ok: false,
      error: 'not_found',
      mint: 'NoTfOuNd11111111111111111111111111111111111',
    };
  }
  if (trimmed === 'demo:api-unavailable') {
    return {
      ok: false,
      error: 'api_unavailable',
      mint: AURORA_MINT,
    };
  }
  if (trimmed === 'demo:partial') {
    const aurora = DEMO_REPORTS[AURORA_MINT];
    return {
      ok: false,
      error: 'partial_data',
      mint: AURORA_MINT,
      partialReport: {
        ...aurora,
        isPartial: true,
        classification: 'unknown',
        verdictHeadline: 'Partial Data',
        verdictSummary:
          'Solana RPC returned mint and freeze permissions, but market and pool data were unavailable. Unverified checks are marked Unknown.',
        counts: { highRisk: 0, warning: 0, noIssue: 3, unknown: 3 },
        market: {
          ...aurora.market,
          liquidityUsd: null,
          liquidityToMcapPct: null,
          top10HoldersPct: null,
          largestHolderPct: null,
          holdersCount: null,
        },
      },
    };
  }

  // Known demo tokens by mint or ticker shortcut
  const upper = trimmed.toUpperCase();
  if (upper === 'AURA' || upper === 'AURORA') {
    return { ok: true, report: DEMO_REPORTS[AURORA_MINT] };
  }
  if (upper === 'LMN' || upper === 'LUMEN') {
    return { ok: true, report: DEMO_REPORTS[Object.keys(DEMO_REPORTS)[1]] };
  }
  if (upper === 'NOVA') {
    return { ok: true, report: DEMO_REPORTS[Object.keys(DEMO_REPORTS)[2]] };
  }

  if (DEMO_REPORTS[trimmed]) {
    return { ok: true, report: DEMO_REPORTS[trimmed] };
  }

  if (!isValidSolanaMintFormat(trimmed)) {
    return {
      ok: false,
      error: 'invalid_address',
      mint: trimmed || '—',
    };
  }

  return {
    ok: true,
    report: buildSyntheticReport(trimmed),
  };
}
