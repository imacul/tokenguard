export interface WalletAccount {
  tokenAccount: string;
  mint: string | null;
  tokenProgram: string;
  balance: string | null;
  rawAmount: string | null;
  decimals: number | null;
  state: string;
  delegate: string | null;
  delegatedAmount: string | null;
  closeAuthority: string | null;
}
export interface WalletInvestigation {
  id: string;
  wallet: string;
  network: string;
  filterMint: string | null;
  observedAt: string;
  accountCount: number;
  displayedAccountCount: number;
  accounts: WalletAccount[];
  findings: Array<{ severity: string; code: string; message: string; tokenAccount: string; mint: string | null }>;
  limitations: string[];
  sources: Array<{ name: string; observedAt: string }>;
}
export async function investigateWallet(wallet: string, mint?: string): Promise<WalletInvestigation> {
  const response = await fetch('/api/v1/wallet-investigations', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ wallet: wallet.trim(), mint: mint?.trim() || undefined }),
  });
  const payload = await response.json() as WalletInvestigation | { error?: { message?: string } };
  if (!response.ok) throw new Error('error' in payload ? payload.error?.message ?? 'Wallet investigation failed.' : 'Wallet investigation failed.');
  return payload as WalletInvestigation;
}
