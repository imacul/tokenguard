import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { WalletInvestigation } from '../services/walletInvestigationClient';

export function WalletInvestigationPage({ report, onBack }: { report: WalletInvestigation; onBack: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (value: string, key: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(key); window.setTimeout(() => setCopied(null), 1500); } catch { setCopied(null); }
  };
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
    <button className="btn-ghost-link" onClick={onBack}>← Back to overview</button>
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="overline">WALLET INVESTIGATION · READ ONLY</span>
      <h1 className="page-title">Wallet holdings review</h1>
      <p className="muted-copy">Token accounts found for this public wallet on Solana Mainnet. This is a snapshot, not an identity check or safety certification.</p>
      <div className="mono" style={{ overflowWrap: 'anywhere', fontSize: 12 }}>{report.wallet}</div>
      <strong>{report.accountCount} token account{report.accountCount === 1 ? '' : 's'} found</strong>
      {report.filterMint && <p className="muted-copy">Filtered to mint: {report.filterMint}</p>}
      <span className="muted-copy" style={{ fontSize: 11 }}>Observed {new Date(report.observedAt).toLocaleString()}</span>
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="section-title">Account-level findings ({report.findings.length})</h2>
      {report.findings.length === 0 ? <div className="card"><strong>No account-level warning found in returned accounts</strong><p className="muted-copy">This only covers frozen state, delegates and close authorities. It does not establish that the held tokens or wallet activity are safe.</p></div> : report.findings.map((item, index) => <div className="card" key={item.code + item.tokenAccount + index}><strong>{item.code.replaceAll('_', ' ')}</strong><p className="muted-copy">{item.message}</p><span className="mono" style={{ fontSize: 11, overflowWrap: 'anywhere' }}>{item.tokenAccount}</span></div>)}
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="section-title">Token accounts</h2>
      {report.accounts.map((account) => <div className="card" key={account.tokenAccount} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><strong>{account.balance ?? 'Balance unavailable'}</strong><span className="status-badge status-unknown">{account.state}</span></div>
        <span className="mono" style={{ fontSize: 11, overflowWrap: 'anywhere' }}>Mint: {account.mint ?? 'Unavailable'}</span>
        <span className="muted-copy" style={{ fontSize: 12 }}>{account.tokenProgram} · {account.decimals ?? '—'} decimals</span>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn-ghost-link" onClick={() => copy(account.tokenAccount, account.tokenAccount)}>{copied === account.tokenAccount ? <Check size={13}/> : <Copy size={13}/>} Copy token account</button>
          {account.delegate && <span className="muted-copy" style={{ fontSize: 11 }}>Delegate: {account.delegate}</span>}
          {account.closeAuthority && <span className="muted-copy" style={{ fontSize: 11 }}>Close authority: {account.closeAuthority}</span>}
        </div>
      </div>)}
      {report.accountCount > report.displayedAccountCount && <p className="muted-copy">Only the first {report.displayedAccountCount} accounts are displayed.</p>}
    </section>
    <section className="card"><strong>What this report does not check</strong><ul className="muted-copy">{report.limitations.map((item) => <li key={item}>{item}</li>)}</ul><p className="muted-copy" style={{ fontSize: 11 }}>Never share your seed phrase or private key. TokenGuard only needs a public wallet address.</p></section>
  </div>;
}
