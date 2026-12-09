import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import posthog from 'posthog-js';
import type { WalletInvestigation } from '../services/walletInvestigationClient';

const money = (value: number | null) => value === null ? 'Unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: value < 1 ? 6 : 2 }).format(value);
const shortAddress = (value: string) => value.length > 18 ? value.slice(0, 8) + '…' + value.slice(-6) : value;

export function WalletInvestigationPage({ report, onBack }: { report: WalletInvestigation; onBack: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (value: string, key: string) => {
    try { await navigator.clipboard.writeText(value); posthog.capture('report_value_copied', { report_type: 'wallet', copied_value: 'token_account' }); setCopied(key); window.setTimeout(() => setCopied(null), 1500); } catch { setCopied(null); }
  };
  const downloadPdf = () => { posthog.capture('report_exported', { report_type: 'wallet', format: 'pdf' }); const previousTitle = document.title; document.title = `Emor-wallet-report-${report.wallet.slice(0, 8)}`; window.print(); document.title = previousTitle; };
  const assessmentTone = report.assessment.level === 'elevated' ? 'var(--danger)' : report.assessment.headline.includes('issuer controls present') ? 'var(--warning)' : report.assessment.level === 'lower_observed_risk' ? 'var(--success)' : 'var(--warning)';
  const assetsByMint = new Map(report.tokenEvidence.map((asset) => [asset.mint, asset]));
  const assetMints = [...new Set(report.accounts.map((account) => account.mint).filter((mint): mint is string => Boolean(mint)))];

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
    <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><button className="btn-ghost-link" onClick={onBack}>← Back to overview</button><button className="btn-secondary" onClick={downloadPdf}><Download size={15} /> Download PDF</button></div>

    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="overline">WALLET INVESTIGATION · READ ONLY</span>
      <h1 className="page-title">Your wallet, explained</h1>
      <p className="muted-copy">A point-in-time review of the token assets and permissions visible on Solana Mainnet. No wallet connection or transaction signing is used.</p>
      <div className="mono" style={{ overflowWrap: 'anywhere', fontSize: 12 }}>{report.wallet}</div>
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        <div><strong style={{ fontSize: 22 }}>{report.accountCount}</strong><div className="muted-copy" style={{ fontSize: 12 }}>Token accounts detected</div></div>
        <div><strong style={{ fontSize: 22 }}>{assetMints.length}</strong><div className="muted-copy" style={{ fontSize: 12 }}>Distinct tokens detected</div></div>
      </div>
      {report.filterMint && <p className="muted-copy">Filtered to mint: <span className="mono">{report.filterMint}</span></p>}
      <span className="muted-copy" style={{ fontSize: 11 }}>Snapshot observed {new Date(report.observedAt).toLocaleString()}</span>
    </section>

    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, borderColor: assessmentTone }}>
      <span className="overline">WALLET ASSESSMENT</span>
      <h2 style={{ margin: 0, fontSize: 20, color: assessmentTone }}>{report.assessment.headline}</h2>
      <p className="muted-copy" style={{ margin: 0 }}>{report.assessment.summary}</p>
      <p className="muted-copy" style={{ margin: 0, fontSize: 12 }}>This assessment is limited to the checks listed below. It is not a rating of the wallet owner's identity, financial decisions, or overall security.</p>
    </section>

    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="section-title">What you hold</h2>
      {assetMints.length === 0 ? <div className="card"><strong>No token holdings returned</strong><p className="muted-copy">The RPC did not return token accounts for this query. This does not include native SOL.</p></div> : assetMints.map((mint) => {
        const asset = assetsByMint.get(mint);
        const holdings = report.accounts.filter((account) => account.mint === mint);
        const total = holdings.reduce((sum, account) => sum + (account.balance === null ? 0 : Number(account.balance)), 0);
        const balanceKnown = holdings.every((account) => account.balance !== null);
        return <div className="card" key={mint} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div><strong style={{ fontSize: 16 }}>{asset?.name || asset?.symbol || 'Unidentified token'}</strong><div className="muted-copy" style={{ fontSize: 12 }}>{asset?.symbol || 'Token'} · {holdings.length} account{holdings.length === 1 ? '' : 's'}</div></div>
            <div style={{ textAlign: 'right' }}><strong style={{ fontSize: 18 }}>{balanceKnown ? total.toLocaleString(undefined, { maximumFractionDigits: 9 }) : 'Balance unavailable'}</strong><div className="muted-copy" style={{ fontSize: 11 }}>Token units</div></div>
          </div>
          {asset?.status === 'available' && balanceKnown && asset.priceUsd !== null && <div className="muted-copy" style={{ fontSize: 12 }}>Indicative holding value: <strong>{money(total * asset.priceUsd)}</strong> <span style={{ fontSize: 11 }}>(balance × latest indexed token price; not a guaranteed sale value)</span></div>}
          <div className="mono" style={{ fontSize: 11, overflowWrap: 'anywhere' }}>Mint: {mint}</div>
          {asset?.status === 'available' ? <>
            <div className="grid-3">
              <div><span className="muted-copy" style={{ fontSize: 11 }}>Price</span><div><strong>{money(asset.priceUsd)}</strong></div></div>
              <div><span className="muted-copy" style={{ fontSize: 11 }}>Market cap</span><div><strong>{money(asset.marketCapUsd)}</strong></div></div>
              <div><span className="muted-copy" style={{ fontSize: 11 }}>Top pool liquidity</span><div><strong>{money(asset.liquidityUsd)}</strong></div></div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <strong style={{ fontSize: 13 }}>Token permissions</strong>
              <div className="muted-copy" style={{ fontSize: 12 }}>Mint authority: {asset.mintAuthority ? 'Active — can authorize additional supply' : 'Disabled — no mint authority set'}</div>
              <div className="muted-copy" style={{ fontSize: 12 }}>Freeze authority: {asset.freezeAuthority ? 'Active — can freeze token accounts' : 'Disabled — no freeze authority set'}</div>
              <div className="muted-copy" style={{ fontSize: 12 }}>Program: {asset.tokenProgram === 'spl-token' ? 'Solana Token Program (SPL Token)' : asset.tokenProgram === 'token-2022' ? 'Token-2022' : asset.tokenProgram}</div>
              {asset.issuerName && asset.issuerContext && <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}><strong style={{ fontSize: 12 }}>Recognized issuer: {asset.issuerName}</strong><p className="muted-copy" style={{ margin: 0, fontSize: 12 }}>{asset.issuerContext}</p></div>}
              {asset.warnings.map((warning) => <p className="muted-copy" key={warning} style={{ color: 'var(--warning)', margin: 0, fontSize: 12 }}>{warning}</p>)}
              {asset.marketWarnings.map((warning) => <p className="muted-copy" key={warning} style={{ margin: 0, fontSize: 12 }}>Market-data note: {warning}</p>)}
            </div>
          </> : <p className="muted-copy" style={{ color: 'var(--warning)' }}>Token-level inspection unavailable: {asset?.error || 'No token evidence was returned.'}</p>}
          <div className="muted-copy" style={{ fontSize: 11 }}>Asset evidence observed {asset ? new Date(asset.observedAt).toLocaleString() : '—'}. Market figures are third-party context, not a valuation guarantee.</div>
        </div>;
      })}
    </section>

    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="section-title">Account permissions and conditions</h2>
      {report.findings.length === 0 ? <div className="card"><strong>No flagged account condition found</strong><p className="muted-copy">No frozen state, delegate, or separate close authority was detected in the returned accounts. This says nothing about transaction history or the safety of future recipients.</p></div> : report.findings.map((item, index) => <div className="card" key={item.code + item.tokenAccount + index}><strong>{item.code.replaceAll('_', ' ')}</strong><p className="muted-copy">{item.message}</p><span className="mono" style={{ fontSize: 11, overflowWrap: 'anywhere' }}>{item.tokenAccount}</span></div>)}
      {report.accounts.map((account) => <div className="card" key={account.tokenAccount} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><strong>{account.balance ?? 'Balance unavailable'} token units</strong><span className="status-badge status-unknown">{account.state === 'initialized' ? 'Active account' : account.state}</span></div>
        <span className="muted-copy" style={{ fontSize: 12 }}>{account.tokenProgram} · {account.decimals ?? '—'} decimals</span>
        {account.delegate && <span className="muted-copy" style={{ fontSize: 12 }}>Delegate: {account.delegate} · Allowance: {account.delegatedAmount ?? 'not returned'}</span>}
        {account.closeAuthority && <span className="muted-copy" style={{ fontSize: 12 }}>Separate close authority: {account.closeAuthority}</span>}
        <button className="btn-ghost-link" style={{ alignSelf: 'flex-start' }} onClick={() => copy(account.tokenAccount, account.tokenAccount)}>{copied === account.tokenAccount ? <Check size={13}/> : <Copy size={13}/>} Copy token account ({shortAddress(account.tokenAccount)})</button>
      </div>)}
      {report.accountCount > report.displayedAccountCount && <p className="muted-copy">Only the first {report.displayedAccountCount} accounts are displayed.</p>}
    </section>

    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <strong>What Emor checked</strong>
      <ul className="muted-copy">{report.coverage.checked.map((item) => <li key={item}>{item}</li>)}</ul>
      <strong>What remains unchecked</strong>
      <ul className="muted-copy">{report.coverage.notChecked.map((item) => <li key={item}>{item}</li>)}</ul>
      <strong>Important limitations</strong>
      <ul className="muted-copy">{report.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
      <p className="muted-copy" style={{ fontSize: 11 }}>Never share your seed phrase or private key. Emor only needs a public address. It does not connect to your wallet or move funds.</p>
    </section>
  </div>;
}
