export type NavTab = 'home' | 'history' | 'learn' | 'settings';

export type RiskClassification = 'high_risk' | 'warning' | 'no_issue' | 'unknown';

export type ChartRange = '1H' | '24H' | '7D' | '30D' | 'ALL';

export type DisplayCurrency = 'USD' | 'EUR' | 'SOL';

export type TimestampMode = 'UTC' | 'Local';

export type ThemeMode = 'default' | 'midnight';

export type InvestigationErrorKind =
  | 'invalid_address'
  | 'unsupported_token'
  | 'not_found'
  | 'api_unavailable'
  | 'partial_data';

export interface ContractCheck {
  id: string;
  title: string;
  status: RiskClassification;
  summary: string;
  source: string;
}

export interface PricePoint {
  label: string;
  priceUsd: number;
}

export interface TradeActivity {
  id: string;
  side: 'Buy' | 'Sell';
  timestampUtc: string;
  valueUsd: number;
  txShort: string;
  txFull: string;
}

export interface SecurityFinding {
  id: string;
  severity: RiskClassification;
  title: string;
  description: string;
  observedLine: string;
  evidenceDetails?: string;
  thresholdLine: string;
  methodLine: string;
  excludesLine?: string;
  provenance: string;
  observedAtUtc: string;
}

export interface SourceProvenance {
  name: string;
  role: string;
  freshness: string;
}

export interface TokenReport {
  id: string;
  mint: string;
  name: string;
  symbol: string;
  imageUrl?: string | null;
  network: string;
  classification: RiskClassification;
  verdictHeadline: string;
  verdictSummary: string;
  evaluatedChecks: number;
  counts: {
    highRisk: number;
    warning: number;
    noIssue: number;
    unknown: number;
  };
  snapshotUtc: string;
  isIllustrative: boolean;
  isPartial?: boolean;
  keySignal: string;
  contractChecks: ContractCheck[];
  contractSourceNote: string;
  market: {
    marketCapUsd: number | null;
    fullyDilutedValuationUsd: number | null;
    volume24hUsd: number | null;
    priceUsd: number | null;
    priceChange7dPct: number | null;
    circulatingSupply: string;
    liquidityUsd: number | null;
    liquidityToMcapPct: number | null;
    poolNote: string;
    dataWarnings: string[];
    top10HoldersPct: number | null;
    largestHolderPct: number | null;
    holdersCount: number | null;
    priceSeries: Record<ChartRange, PricePoint[]>;
    recentTrades: TradeActivity[];
  };
  findings: SecurityFinding[];
  sources: SourceProvenance[];
}

export interface HistoryEntry {
  id: string;
  mint: string;
  name: string;
  symbol: string;
  imageUrl?: string | null;
  classification: RiskClassification;
  keySignal: string;
  checkedUtc: string;
  isIllustrative?: boolean;
}

export interface LearnArticle {
  slug: string;
  topic: string;
  readTime: string;
  title: string;
  summary: string;
  featured?: boolean;
  sections: {
    id: string;
    heading: string;
    body: string;
    codeExample?: string;
  }[];
}

export interface AppSettings {
  theme: ThemeMode;
  saveHistory: boolean;
  shareAnalytics: boolean;
  shareReplay?: boolean;
  currency: DisplayCurrency;
  timestampMode: TimestampMode;
  walletConnected: boolean;
}
