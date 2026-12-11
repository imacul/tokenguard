import { diagnostic } from './analytics';
export interface WalletAccount {
  tokenAccount: string; mint: string | null; tokenProgram: string;
  balance: string | null; rawAmount: string | null; decimals: number | null;
  state: string; delegate: string | null; delegatedAmount: string | null; closeAuthority: string | null;
}
export interface WalletTokenEvidence {
  mint: string; status: 'available' | 'unavailable';
  name: string | null; symbol: string | null; tokenProgram: string | null; decimals: number | null;
  mintAuthority: string | null; freezeAuthority: string | null;
  issuerName: string | null; issuerContext: string | null;
  priceUsd: number | null; marketCapUsd: number | null; liquidityUsd: number | null;
  marketObservedAt: string | null; marketWarnings: string[];
  source: string; observedAt: string; warnings: string[]; error?: string;
}
export interface WalletInvestigation {
  id: string; wallet: string; network: string; filterMint: string | null; observedAt: string;
  accountCount: number; displayedAccountCount: number; accounts: WalletAccount[];
  findings: Array<{ severity: string; code: string; message: string; tokenAccount: string; mint: string | null }>;
  tokenEvidence: WalletTokenEvidence[];
  assessment: { level: 'elevated' | 'lower_observed_risk' | 'insufficient_evidence'; headline: string; summary: string };
  coverage: { checked: string[]; notChecked: string[] };
  limitations: string[];
  sources: Array<{ name: string; observedAt: string }>;
}
export async function investigateWallet(wallet: string, mint?: string): Promise<WalletInvestigation> {
  const started = performance.now();
  let status: number | undefined;
  try {
  const response = await fetch('/api/v1/wallet-investigations', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ wallet: wallet.trim(), mint: mint?.trim() || undefined }),
  });
  status = response.status;
  const payload = await response.json() as WalletInvestigation | { error?: { message?: string } };
  if (!response.ok) throw new Error('error' in payload ? payload.error?.message ?? 'Wallet investigation failed.' : 'Wallet investigation failed.');
  diagnostic('wallet_investigation', started, 'success', status);
  return payload as WalletInvestigation;
  } catch (error) {
    diagnostic('wallet_investigation', started, 'failure', status, status !== undefined && status >= 400 ? 'http_error' : 'network_or_decode');
    throw error;
  }
}
