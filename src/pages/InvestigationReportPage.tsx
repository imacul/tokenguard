import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, RefreshCw } from 'lucide-react';
import posthog from 'posthog-js';
import type { DisplayCurrency, TimestampMode, TokenReport } from '../types/tokenguard';
import { downloadReportJson, formatCompactCurrency, formatPrice, formatTimestamp } from '../utils/formatters';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TokenAvatar } from '../components/ui/TokenAvatar';

interface Props {
  report: TokenReport;
  currency: DisplayCurrency;
  timestampMode: TimestampMode;
  onBackHome: () => void;
  onReinvestigate: (mint: string) => void;
}
const valueOrUnknown = (value: number | null, formatter: (n: number) => string) => value === null ? 'Unavailable' : formatter(value);

export function InvestigationReportPage({ report, currency, timestampMode, onBackHome, onReinvestigate }: Props) {
  const [copied, setCopied] = useState(false);
  const [copiedFinding, setCopiedFinding] = useState<string | null>(null);
  const copyMint = async () => {
    try { await navigator.clipboard.writeText(report.mint); posthog.capture('report_value_copied', { report_type: 'token', copied_value: 'mint' }); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setCopied(false); }
  };
  const downloadPdf = () => { posthog.capture('report_exported', { report_type: 'token', format: 'pdf' }); const previousTitle = document.title; document.title = `Emor-token-report-${report.symbol || report.mint.slice(0, 8)}`; window.print(); document.title = previousTitle; };
  const metrics = [
    ['Price', valueOrUnknown(report.market.priceUsd, (n) => formatPrice(n, currency))],
    ['Market cap', valueOrUnknown(report.market.marketCapUsd, (n) => formatCompactCurrency(n, currency))],
    ['Fully diluted valuation', valueOrUnknown(report.market.fullyDilutedValuationUsd, (n) => formatCompactCurrency(n, currency))],
    ['24h volume', valueOrUnknown(report.market.volume24hUsd, (n) => formatCompactCurrency(n, currency))],
    ['Top indexed pool liquidity', valueOrUnknown(report.market.liquidityUsd, (n) => formatCompactCurrency(n, currency))],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <button className="btn-ghost-link" onClick={onBackHome}>← Back to overview</button>
        <div className="no-print" style={{ display: 'flex', gap: 14, fontSize: 12, flexWrap: 'wrap' }}>
          <a href={`https://solscan.io/token/${report.mint}`} target="_blank" rel="noreferrer" onClick={() => posthog.capture('solscan_link_clicked', { report_type: 'token' })}><ExternalLink size={13} /> View on Solscan</a>
          <button className="btn-ghost-link" onClick={() => { posthog.capture('report_exported', { report_type: 'token', format: 'json' }); downloadReportJson(report); }}><Download size={13} /> Export JSON</button>
          <button className="btn-ghost-link" onClick={downloadPdf}><Download size={13} /> Download PDF</button>
          <button className="btn-ghost-link" onClick={() => onReinvestigate(report.mint)}><RefreshCw size={13} /> Refresh</button>
        </div>
      </div>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <TokenAvatar symbol={report.symbol} imageUrl={report.imageUrl} size={52} />
          <div><h1 className="page-title">{report.name}</h1><span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>{report.symbol} · {report.network}</span></div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span className="mono" style={{ fontSize: 11, wordBreak: 'break-all' }}>{report.mint}</span>
          <button className="btn-ghost-link" onClick={copyMint}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? 'Copied' : 'Copy mint'}</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <StatusBadge status={report.classification} label={report.verdictHeadline} />
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{report.isPartial ? 'Partial report — some evidence unavailable' : 'Live provider response'}</span>
        </div>
        <p className="muted-copy">{report.verdictSummary}</p>
        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>Generated {formatTimestamp(report.snapshotUtc, timestampMode)} · {report.evaluatedChecks} findings</div>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <strong>Assessment coverage</strong>
        <p className="muted-copy" style={{ fontSize: 12, margin: 0 }}>This report currently checks mint and freeze authorities, token-program ownership and available market snapshots. It does not yet verify issuer reserves or attestations, holder concentration, Token-2022 extension behaviour, historical wallet activity, or whether a destination address is trustworthy.</p>
        <p className="muted-copy" style={{ fontSize: 12, margin: 0 }}>A lower observed risk means only that no warning was found in the checks shown here. It is not a recommendation to buy, sell or hold.</p>
      </section>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="section-title">On-chain permissions</h2>
        <div className="grid-3">
          {report.contractChecks.map((check) => <div className="card" key={check.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong>{check.title}</strong><StatusBadge status={check.status} /><p className="muted-copy" style={{ fontSize: 12, overflowWrap: 'anywhere' }}>{check.summary}</p><span style={{ fontSize: 10, color: 'var(--muted)' }}>{check.source}</span>
          </div>)}
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="section-title">Market data</h2>
        <div className="grid-4">{metrics.map(([label, value]) => <div className="card-compact" key={label}><div className="muted-copy" style={{ fontSize: 12 }}>{label}</div><strong style={{ fontSize: 20 }}>{value}</strong></div>)}</div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="muted-copy" style={{ fontSize: 12 }}>Supply</span><strong>{report.market.circulatingSupply}</strong>
          <span className="muted-copy" style={{ fontSize: 12 }}>{report.market.poolNote}</span>
          {report.market.dataWarnings.map((warning) => <p className="muted-copy" key={warning} style={{ fontSize: 12, color: 'var(--warning)' }}>Data quality note: {warning}</p>)}
          {report.market.priceChange7dPct !== null && <span className="muted-copy" style={{ fontSize: 12 }}>Indexed 24h price change: {report.market.priceChange7dPct.toFixed(2)}%</span>}
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="section-title">Findings and evidence</h2>
        {report.findings.map((finding) => <div className="finding-card" key={finding.id} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><StatusBadge status={finding.severity} /><strong>{finding.title}</strong></div>
          <p className="muted-copy" style={{ fontSize: 13 }}>{finding.description}</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><span className="mono" style={{ fontSize: 11, overflowWrap: 'anywhere' }}>{finding.observedLine}</span>{finding.observedLine.startsWith('Authority address: ') && <button type="button" className="btn-ghost-link" onClick={async () => { const address = finding.observedLine.replace('Authority address: ', ''); try { await navigator.clipboard.writeText(address); posthog.capture('report_value_copied', { report_type: 'token', copied_value: 'authority_address' }); setCopiedFinding(finding.id); window.setTimeout(() => setCopiedFinding(null), 1500); } catch { setCopiedFinding(null); } }}>{copiedFinding === finding.id ? <Check size={13} /> : <Copy size={13} />}{copiedFinding === finding.id ? 'Copied' : 'Copy address'}</button>}</div>
          <details style={{ fontSize: 11, color: 'var(--muted)' }}><summary style={{ cursor: 'pointer' }}>Advanced evidence details</summary><div style={{ marginTop: 8 }}>Verified using {finding.provenance}. Observed {formatTimestamp(finding.observedAtUtc, timestampMode)}.</div>{finding.evidenceDetails && <pre className="mono" style={{ marginTop: 8, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{finding.evidenceDetails}</pre>}<div style={{ marginTop: 4 }}>{finding.methodLine}</div></details>
          <div className="muted-copy" style={{ fontSize: 10 }}>Observed {formatTimestamp(finding.observedAtUtc, timestampMode)}</div>
        </div>)}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 className="section-title">Sources and freshness</h2>
        {report.sources.map((source) => <div className="card-compact" key={source.name}><strong>{source.name}</strong><p className="muted-copy" style={{ fontSize: 12 }}>{source.role} · {source.freshness}</p></div>)}
        <p className="muted-copy" style={{ fontSize: 11 }}>Emor reports observable data, not a safety guarantee. Liquidity is not proof of locked liquidity. Data may change after this snapshot.</p>
      </section>
    </div>
  );
}
