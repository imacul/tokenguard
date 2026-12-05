import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Download, ExternalLink, RefreshCw } from 'lucide-react';
import type { DisplayCurrency, TimestampMode, TokenReport } from '../types/tokenguard';
import {
  downloadReportJson,
  formatCompactCurrency,
  formatPrice,
  formatTimeOnly,
  formatTimestamp,
  formatTradeValue,
} from '../utils/formatters';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TokenAvatar } from '../components/ui/TokenAvatar';
import { PriceHistoryChart } from '../components/charts/PriceHistoryChart';

interface InvestigationReportPageProps {
  report: TokenReport;
  currency: DisplayCurrency;
  timestampMode: TimestampMode;
  onBackHome: () => void;
  onReinvestigate: (mint: string) => void;
}

export function InvestigationReportPage({
  report,
  currency,
  timestampMode,
  onBackHome,
  onReinvestigate,
}: InvestigationReportPageProps) {
  const [copiedMint, setCopiedMint] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const first = report.findings[0]?.id;
    return first ? { [first]: true } : {};
  });
  const [mobileFindingsOnly, setMobileFindingsOnly] = useState(false);

  const handleCopyMint = async () => {
    try {
      await navigator.clipboard.writeText(report.mint);
      setCopiedMint(true);
      window.setTimeout(() => setCopiedMint(false), 1800);
    } catch {
      setCopiedMint(false);
    }
  };

  const toggleFinding = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const verdictClass =
    report.classification === 'high_risk'
      ? 'card-verdict-danger'
      : report.classification === 'no_issue'
      ? 'card-verdict-success'
      : 'card-verdict-warning';

  const liqRatio = report.market.liquidityToMcapPct ?? 0;
  const top10Pct = report.market.top10HoldersPct ?? 0;
  const largestPct = report.market.largestHolderPct ?? 0;
  const otherTop10Pct = Math.max(0, top10Pct - largestPct);
  const remainingHoldersPct = Math.max(0, 100 - top10Pct);

  if (mobileFindingsOnly) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <button
          type="button"
          className="btn-ghost-link"
          style={{ fontSize: 12 }}
          onClick={() => setMobileFindingsOnly(false)}
        >
          ← Back to investigation report
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="overline">SECURITY FINDINGS</span>
          <h1 className="page-title">Understand the findings</h1>
          <p className="muted-copy" style={{ fontSize: 13 }}>
            Observed evidence and methodology for {report.name} ({report.symbol}).
          </p>
        </div>

        {report.findings.map((f) => (
          <div key={f.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <StatusBadge status={f.severity} />
            </div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{f.title}</h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text)' }}>{f.description}</p>
            <div
              style={{
                background: 'var(--bg)',
                borderRadius: 8,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="mono" style={{ fontSize: 10, color: 'var(--primary)' }}>
                {f.observedLine} · {f.thresholdLine}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                {f.methodLine}
                {f.excludesLine ? ` · ${f.excludesLine}` : ''}
              </div>
            </div>
            <hr className="divider" />
            <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 500 }}>{f.provenance}</div>
            <div className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
              Observed {formatTimestamp(f.observedAtUtc, timestampMode)}
            </div>
          </div>
        ))}

        <p className="muted-copy" style={{ fontSize: 12 }}>
          No Issue Detected describes only the checks performed. It does not mean a token is safe.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Identity & Actions */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn-ghost-link"
            style={{ color: 'var(--muted)', fontSize: 12 }}
            onClick={onBackHome}
          >
            ← Back to overview
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: 'var(--muted)' }}>
            <a
              href={`https://solscan.io/token/${report.mint}`}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <ExternalLink size={13} />
              <span>View on Solscan</span>
            </a>
            <span>·</span>
            <button
              type="button"
              className="btn-ghost-link"
              style={{ color: 'var(--muted)', fontSize: 12, fontWeight: 400 }}
              onClick={() => downloadReportJson(report)}
            >
              <Download size={13} />
              <span>Export report</span>
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <TokenAvatar symbol={report.symbol} size={56} />
            <div>
              <h1 className="page-title">{report.name}</h1>
              <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                {report.symbol} · {report.network}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => onReinvestigate(report.mint)}
          >
            <RefreshCw size={15} />
            <span>Reinvestigate</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
            MINT
          </span>
          <span className="mono" style={{ fontSize: 12, color: 'var(--muted)', wordBreak: 'break-all' }}>
            {report.mint}
          </span>
          <button
            type="button"
            onClick={handleCopyMint}
            title="Copy mint address"
            style={{
              background: 'transparent',
              border: 0,
              padding: 0,
              color: 'var(--primary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
            }}
          >
            {copiedMint ? <Check size={14} /> : <Copy size={14} />}
            {copiedMint && <span>Copied</span>}
          </button>
        </div>
      </section>

      {/* Overall investigation verdict */}
      <section className={verdictClass} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <StatusBadge status={report.classification} label={report.verdictHeadline} />
            <span style={{ fontSize: 16, fontWeight: 600 }}>Overall investigation verdict</span>
          </div>
          {report.isIllustrative && (
            <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
              ILLUSTRATIVE SNAPSHOT
            </span>
          )}
        </div>

        <p style={{ margin: 0, fontSize: 14, maxWidth: 1000 }}>{report.verdictSummary}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, fontSize: 12 }}>
          <span style={{ color: 'var(--muted)' }}>{report.evaluatedChecks} checks evaluated</span>
          <span style={{ color: 'var(--danger)' }}>{report.counts.highRisk} High Risk</span>
          <span style={{ color: 'var(--warning)' }}>{report.counts.warning} Warning</span>
          <span style={{ color: 'var(--success)' }}>{report.counts.noIssue} No Issue Detected</span>
          <span style={{ color: 'var(--muted)' }}>{report.counts.unknown} Unknown</span>
        </div>

        <span style={{ fontSize: 11, color: 'var(--muted)' }}>
          {report.isIllustrative ? 'Illustrative snapshot' : 'Snapshot'} ·{' '}
          {formatTimestamp(report.snapshotUtc, timestampMode)} ·{' '}
          {report.isIllustrative ? 'Not live' : 'Read-only RPC'}
        </span>
      </section>

      {/* Contract permissions */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h2 className="section-title">Contract permissions</h2>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{report.contractSourceNote}</span>
        </div>

        <div className="grid-3">
          {report.contractChecks.map((chk) => (
            <div
              key={chk.id}
              className="card-compact"
              style={{
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 600 }}>{chk.title}</span>
              <div>
                <StatusBadge status={chk.status} />
              </div>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{chk.summary}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Market intelligence */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h2 className="section-title">Market intelligence</h2>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            {currency} · Illustrative 7-day snapshot
          </span>
        </div>

        <div className="grid-4">
          {[
            {
              label: 'Market cap',
              value: report.isPartial ? 'Unknown' : formatCompactCurrency(report.market.marketCapUsd, currency),
            },
            {
              label: '24h volume',
              value: report.isPartial ? 'Unknown' : formatCompactCurrency(report.market.volume24hUsd, currency),
            },
            {
              label: 'Token price',
              value: report.isPartial ? 'Unknown' : formatPrice(report.market.priceUsd, currency),
            },
            {
              label: 'Circulating supply',
              value: report.market.circulatingSupply,
            },
          ].map((m) => (
            <div
              key={m.label}
              className="card-compact"
              style={{
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{m.label}</span>
              <span style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.3 }}>{m.value}</span>
            </div>
          ))}
        </div>

        <div className="grid-chart-trades">
          <PriceHistoryChart
            series={report.market.priceSeries}
            change7dPct={report.market.priceChange7dPct}
            currency={currency}
          />

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="card-title">Recent activity</h3>
              <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                18 Feb 2025 · {timestampMode}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'var(--muted)',
              }}
            >
              <span>SIDE / TIME</span>
              <span>VALUE ({currency}) · TX</span>
            </div>

            {report.market.recentTrades.map((trade) => (
              <div key={trade.id}>
                <hr className="divider" style={{ marginBottom: 12 }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: trade.side === 'Buy' ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {trade.side}
                    </div>
                    <div className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                      {formatTimeOnly(trade.timestampUtc, timestampMode)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span className="mono" style={{ fontSize: 12 }}>
                      {formatTradeValue(trade.valueUsd, currency)}
                    </span>
                    <a
                      href={`https://solscan.io/tx/${trade.txFull}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mono"
                      style={{ fontSize: 10, color: 'var(--primary)' }}
                    >
                      {trade.txShort}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Liquidity & Holder Concentration */}
        <div className="grid-2">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="card-title">Liquidity</h3>
              <StatusBadge
                status={
                  report.market.liquidityToMcapPct === null
                    ? 'unknown'
                    : report.market.liquidityToMcapPct < 10
                    ? 'warning'
                    : 'no_issue'
                }
              />
            </div>

            <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 26, fontWeight: 600 }}>
                  {report.market.liquidityUsd !== null
                    ? formatCompactCurrency(report.market.liquidityUsd, currency)
                    : 'Unknown'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Total pool liquidity</div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 600,
                    color:
                      report.market.liquidityToMcapPct === null
                        ? 'var(--muted)'
                        : report.market.liquidityToMcapPct < 10
                        ? 'var(--warning)'
                        : 'var(--success)',
                  }}
                >
                  {report.market.liquidityToMcapPct !== null
                    ? `${report.market.liquidityToMcapPct.toFixed(1)}%`
                    : 'Unknown'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Liquidity / market cap</div>
              </div>
            </div>

            <div className="seg-bar">
              <div
                className="seg-bar-item"
                style={{
                  width: `${Math.min(100, Math.max(4, liqRatio))}%`,
                  background: liqRatio < 10 ? 'var(--warning)' : 'var(--success)',
                }}
              />
              <div
                className="seg-bar-item"
                style={{
                  flex: 1,
                  background: 'var(--border)',
                }}
              />
            </div>

            <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', whiteSpace: 'pre-line' }}>
              {report.market.poolNote}
            </p>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="card-title">Holder concentration</h3>
              <StatusBadge
                status={
                  report.market.top10HoldersPct === null
                    ? 'unknown'
                    : report.market.top10HoldersPct > 50
                    ? 'high_risk'
                    : report.market.top10HoldersPct > 30
                    ? 'warning'
                    : 'no_issue'
                }
              />
            </div>

            <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap' }}>
              <div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 600,
                    color:
                      report.market.top10HoldersPct === null
                        ? 'var(--muted)'
                        : report.market.top10HoldersPct > 50
                        ? 'var(--danger)'
                        : report.market.top10HoldersPct > 30
                        ? 'var(--warning)'
                        : 'var(--success)',
                  }}
                >
                  {report.market.top10HoldersPct !== null
                    ? `${report.market.top10HoldersPct.toFixed(1)}%`
                    : 'Unknown'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Top 10 wallets</div>
              </div>
              <div>
                <div style={{ fontSize: 26, fontWeight: 600 }}>
                  {report.market.largestHolderPct !== null
                    ? `${report.market.largestHolderPct.toFixed(1)}%`
                    : 'Unknown'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Largest wallet</div>
              </div>
            </div>

            <div className="seg-bar">
              <div
                className="seg-bar-item"
                style={{ width: `${largestPct}%`, background: 'var(--warning)' }}
              />
              <div
                className="seg-bar-item"
                style={{ width: `${otherTop10Pct}%`, background: 'var(--primary)' }}
              />
              <div
                className="seg-bar-item"
                style={{ width: `${remainingHoldersPct}%`, background: 'var(--border)' }}
              />
            </div>

            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              <div>
                <span style={{ color: 'var(--warning)' }}>◼</span> Top 10{' '}
                {report.market.top10HoldersPct ?? '—'}% &nbsp;&nbsp;&nbsp;
                <span style={{ color: 'var(--border)' }}>◼</span> Others{' '}
                {remainingHoldersPct.toFixed(1)}%
              </div>
              <div>
                {report.market.holdersCount?.toLocaleString() ?? 'Unknown'} holders · Known pool and
                burn accounts excluded
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Understand the findings */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h2 className="section-title">Understand the findings</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              Select a finding to explore its evidence
            </span>
            <button
              type="button"
              className="btn-ghost-link mobile-only"
              style={{ fontSize: 12 }}
              onClick={() => setMobileFindingsOnly(true)}
            >
              View full findings →
            </button>
          </div>
        </div>

        {report.findings.map((finding) => {
          const isOpen = !!expandedIds[finding.id];
          return (
            <div key={finding.id} className="finding-card">
              <button
                type="button"
                className="finding-header-btn"
                onClick={() => toggleFinding(finding.id)}
                aria-expanded={isOpen}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <StatusBadge status={finding.severity} />
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{finding.title}</span>
                </div>
                {isOpen ? (
                  <ChevronUp size={18} color="#8491A8" />
                ) : (
                  <ChevronDown size={18} color="#8491A8" />
                )}
              </button>

              {isOpen && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <p className="muted-copy" style={{ fontSize: 13 }}>
                    {finding.description}
                  </p>

                  <div className="finding-evidence-well">
                    <div>
                      <div
                        style={{
                          color:
                            finding.severity === 'high_risk'
                              ? 'var(--danger)'
                              : finding.severity === 'warning'
                              ? 'var(--warning)'
                              : finding.severity === 'no_issue'
                              ? 'var(--success)'
                              : 'var(--muted)',
                        }}
                      >
                        {finding.observedLine}
                      </div>
                      <div style={{ color: 'var(--muted)' }}>{finding.thresholdLine}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--muted)' }}>{finding.methodLine}</div>
                      {finding.excludesLine && (
                        <div style={{ color: 'var(--muted)' }}>{finding.excludesLine}</div>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                      fontSize: 11,
                      color: 'var(--muted)',
                    }}
                  >
                    <span style={{ color: 'var(--primary)' }}>{finding.provenance}</span>
                    <span>Observed {formatTimestamp(finding.observedAtUtc, timestampMode)}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Sources & freshness */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <hr className="divider" />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h3 className="card-title">Sources &amp; freshness</h3>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            Illustrative snapshot · 18 Feb 2025 · All times {timestampMode}
          </span>
        </div>

        <div className="grid-3">
          {report.sources.map((src) => (
            <div key={src.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--primary)' }}>
                {src.name} · {src.role}
              </span>
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>{src.freshness}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            background: 'var(--surface-inset)',
            borderRadius: 8,
            padding: '14px 16px',
            fontSize: 11,
            color: 'var(--muted)',
          }}
        >
          Illustrative sample data. Sources are credited for their intended roles; connect the
          backend service for live RPC and market queries. No Issue Detected is not a guarantee of
          safety. Market conditions, permissions and ownership may change.
        </div>
      </section>
    </>
  );
}
