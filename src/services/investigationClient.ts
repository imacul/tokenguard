import { diagnostic } from './analytics';
import type { InvestigationErrorKind, TokenReport, RiskClassification } from '../types/tokenguard';

export type InvestigationResult =
  | { ok: true; report: TokenReport }
  | { ok: false; error: InvestigationErrorKind; mint: string };

interface ApiFinding {
  id: string;
  severity: string;
  title: string;
  explanation: string;
  evidence?: Record<string, unknown>;
  source: string;
  observedAt: string;
}

interface ApiInvestigation {
  id: string;
  mint: string;
  network: string;
  status: 'complete' | 'partial';
  generatedAt: string;
  token: { name: string | null; symbol: string | null; imageUrl?: string | null; decimals: number; supplyBaseUnits: string; tokenProgram: string };
  authorities: { mint: string | null; freeze: string | null };
  market: {
    status: 'available' | 'unavailable';
    priceUsd?: number | null;
    marketCapUsd?: number | null;
    fullyDilutedValuationUsd?: number | null;
    volume24hUsd?: number | null;
    priceChange24hPct?: number | null;
    topPoolLiquidityUsd?: number | null;
    topPoolAddress?: string | null;
    source?: string;
    observedAt?: string;
    dataWarnings?: string[];
    reason?: string;
  };
  findings: ApiFinding[];
  sources: Array<{ name: string; observedAt: string }>;
}

const validMint = (value: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);

function classification(value: string): RiskClassification {
  if (value === 'warning' || value === 'high_risk' || value === 'no_issue') return value;
  return 'unknown';
}

function toReport(data: ApiInvestigation): TokenReport {
  const findings = data.findings.map((finding) => ({
    id: finding.id,
    severity: classification(finding.severity),
    title: finding.title,
    description: finding.explanation,
    observedLine: finding.id === 'mint-authority' && typeof finding.evidence?.mintAuthority === 'string' ? `Authority address: ${finding.evidence.mintAuthority}`
      : finding.id === 'freeze-authority' && typeof finding.evidence?.freezeAuthority === 'string' ? `Authority address: ${finding.evidence.freezeAuthority}`
        : 'See advanced evidence details',
    evidenceDetails: finding.evidence ? JSON.stringify(finding.evidence, null, 2) : undefined,
    thresholdLine: 'INTERPRETATION  Descriptive evidence; no safety guarantee',
    methodLine: `METHOD  ${finding.source}`,
    provenance: finding.source,
    observedAtUtc: finding.observedAt,
  }));
  const counts = {
    highRisk: findings.filter((item) => item.severity === 'high_risk').length,
    warning: findings.filter((item) => item.severity === 'warning').length,
    noIssue: findings.filter((item) => item.severity === 'no_issue').length,
    unknown: findings.filter((item) => item.severity === 'unknown').length,
  };
  const hasMarket = data.market.status === 'available';
  const hasRiskSignal = counts.highRisk > 0 || counts.warning > 0;
  const classificationResult: RiskClassification = hasRiskSignal
    ? (counts.highRisk > 0 ? 'high_risk' : 'warning')
    : hasMarket ? 'no_issue' : 'unknown';
  const marketCap = hasMarket ? data.market.marketCapUsd ?? null : null;
  const liquidity = hasMarket ? data.market.topPoolLiquidityUsd ?? null : null;
  const keySignal = data.authorities.mint
    ? 'Mint authority remains active'
    : data.authorities.freeze
      ? 'Freeze authority remains active'
      : 'Review observed evidence';
  return {
    id: data.id,
    mint: data.mint,
    name: data.token.name || 'Unknown token',
    symbol: data.token.symbol || '—',
    imageUrl: data.token.imageUrl ?? null,
    network: 'Solana Mainnet',
    classification: classificationResult,
    verdictHeadline: data.status === 'partial' ? 'Partial evidence' : classificationResult === 'no_issue' ? 'Lower observed risk in checks performed' : classificationResult === 'unknown' ? 'Insufficient evidence' : classificationResult === 'high_risk' ? 'High-priority warning' : 'Active permissions found',
    verdictSummary: data.status === 'partial'
      ? 'This report contains verified observations, but market data was unavailable. Missing evidence is not a clean result.'
      : hasRiskSignal
        ? 'One or more token permissions are active. These permissions can affect token holders, but their presence alone does not prove malicious activity. Review the evidence before interacting.'
        : 'No flagged issue was found in the checks performed. This is not a safety certification or a prediction.',
    evaluatedChecks: findings.length,
    counts,
    snapshotUtc: data.generatedAt,
    isIllustrative: false,
    isPartial: data.status === 'partial',
    keySignal,
    contractSourceNote: `Solana RPC · Observed ${data.generatedAt}`,
    contractChecks: [
      { id: 'mint-authority', title: 'Mint authority', status: data.authorities.mint ? 'warning' : 'no_issue', summary: data.authorities.mint ? `Active authority: ${data.authorities.mint}` : 'No mint authority is set on the mint account.', source: 'Solana RPC · getAccountInfo' },
      { id: 'freeze-authority', title: 'Freeze authority', status: data.authorities.freeze ? 'warning' : 'no_issue', summary: data.authorities.freeze ? `Active authority: ${data.authorities.freeze}` : 'No freeze authority is set on the mint account.', source: 'Solana RPC · getAccountInfo' },
      { id: 'token-program', title: 'Token program', status: 'no_issue', summary: data.token.tokenProgram === 'spl-token' ? 'Solana Token Program (SPL Token)' : data.token.tokenProgram === 'token-2022' ? 'Solana Token-2022 Program' : data.token.tokenProgram, source: 'Solana RPC · account owner' },
    ],
    market: {
      marketCapUsd: marketCap,
      fullyDilutedValuationUsd: hasMarket ? data.market.fullyDilutedValuationUsd ?? null : null,
      volume24hUsd: hasMarket ? data.market.volume24hUsd ?? null : null,
      priceUsd: hasMarket ? data.market.priceUsd ?? null : null,
      priceChange7dPct: hasMarket ? data.market.priceChange24hPct ?? null : null,
      circulatingSupply: `${data.token.supplyBaseUnits} base units · ${data.token.decimals} decimals`,
      liquidityUsd: liquidity,
      liquidityToMcapPct: liquidity !== null && marketCap ? (liquidity / marketCap) * 100 : null,
      poolNote: hasMarket ? `Top indexed pool: ${data.market.topPoolAddress || 'address unavailable'}. Pool liquidity is not proof that liquidity is locked.` : data.market.reason || 'Market data unavailable.',
      dataWarnings: hasMarket ? data.market.dataWarnings ?? [] : [],
      top10HoldersPct: null,
      largestHolderPct: null,
      holdersCount: null,
      priceSeries: { '1H': [], '24H': [], '7D': [], '30D': [], ALL: [] },
      recentTrades: [],
    },
    findings,
    sources: data.sources.map((source) => ({ name: source.name, role: 'Evidence source', freshness: `Observed ${source.observedAt}` })),
  };
}

export async function investigateToken(rawInput: string): Promise<InvestigationResult> {
  const mint = rawInput.trim();
  if (!validMint(mint)) return { ok: false, error: 'invalid_address', mint: mint || '—' };

  const started = performance.now();
  let status: number | undefined;
  try {
    const response = await fetch('/api/v1/investigations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mint }),
    });
    status = response.status;
    const payload = await response.json() as ApiInvestigation | { error?: { code?: string; message?: string } };
    if (!response.ok) {
      diagnostic('token_investigation', started, 'failure', status, 'http_error');
      const code = 'error' in payload ? payload.error?.code : undefined;
      const kind: InvestigationErrorKind = code === 'NOT_FOUND' ? 'not_found'
        : code === 'UNSUPPORTED_TOKEN' ? 'unsupported_token'
          : code === 'INVALID_ADDRESS' ? 'invalid_address' : 'api_unavailable';
      return { ok: false, error: kind, mint };
    }
    diagnostic('token_investigation', started, 'success', status);
    return { ok: true, report: toReport(payload as ApiInvestigation) };
  } catch {
    diagnostic('token_investigation', started, 'failure', status, 'network_or_decode');
    return { ok: false, error: 'api_unavailable', mint };
  }
}
