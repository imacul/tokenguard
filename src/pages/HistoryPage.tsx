import { useMemo, useState } from 'react';
import { ChevronRight, History, Search } from 'lucide-react';
import type { HistoryEntry, RiskClassification, TimestampMode } from '../types/tokenguard';
import { AURORA_MINT } from '../data/mockTokens';
import { formatTimestamp } from '../utils/formatters';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TokenAvatar } from '../components/ui/TokenAvatar';

interface HistoryPageProps {
  history: HistoryEntry[];
  saveHistoryEnabled: boolean;
  timestampMode: TimestampMode;
  onSelectToken: (mint: string) => void;
  onGoHome: () => void;
  onGoSettings: () => void;
}

export function HistoryPage({
  history,
  saveHistoryEnabled,
  timestampMode,
  onSelectToken,
  onGoHome,
  onGoSettings,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskClassification>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    const list = history.filter((item) => {
      if (riskFilter !== 'all' && item.classification !== riskFilter) return false;
      if (dateFilter !== 'all') {
        const diffDays = (now - new Date(item.checkedUtc).getTime()) / (1000 * 60 * 60 * 24);
        if (dateFilter === 'today' && diffDays > 1) return false;
        if (dateFilter === 'week' && diffDays > 7) return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.symbol.toLowerCase().includes(q) ||
        item.mint.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const ta = new Date(a.checkedUtc).getTime();
      const tb = new Date(b.checkedUtc).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });
    return list;
  }, [history, query, riskFilter, dateFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Empty state (matches "Empty state · Investigation history")
  if (history.length === 0) {
    return (
      <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="overline">WORKSPACE / HISTORY</span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <h1 className="page-title">Investigation history</h1>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Local browser history</span>
          </div>
        </div>

        <div className="grid-recovery">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  background: 'var(--bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--primary)',
                }}
              >
                <History size={20} />
              </div>
              <span className="overline">NO SAVED REPORTS</span>
            </div>

            <h2 className="page-title">No investigations yet</h2>
            <p className="muted-copy">
              Your history is empty. Start with a Solana token mint address to create your first
              report.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn-primary btn-primary-md" onClick={onGoHome}>
                Investigate a token
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSelectToken(AURORA_MINT)}
              >
                Open AURORA sample
              </button>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className="section-title">Your history is empty</h3>
            <p className="muted-copy">
              Saved investigations will appear here only when history is enabled in Settings.
              {!saveHistoryEnabled && ' (Currently disabled.)'}
            </p>
            <button type="button" className="btn-ghost-link" onClick={onGoSettings}>
              Manage privacy settings →
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="overline">WORKSPACE / HISTORY</span>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h1 className="page-title">Investigation history</h1>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            {history.length} saved {history.length === 1 ? 'snapshot' : 'snapshots'}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <div className="input-box" style={{ minWidth: 260, flex: '1 1 360px' }}>
          <Search size={18} color="#8491A8" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Paste a Solana token mint address or name"
            aria-label="Filter history by token or mint address"
          />
        </div>

        <select
          className="select-pill"
          value={riskFilter}
          onChange={(e) => {
            setRiskFilter(e.target.value as 'all' | RiskClassification);
            setPage(1);
          }}
          aria-label="Filter by risk classification"
        >
          <option value="all">Risk: All classifications</option>
          <option value="high_risk">Risk: High Risk</option>
          <option value="warning">Risk: Warning</option>
          <option value="no_issue">Risk: No Issue Detected</option>
          <option value="unknown">Risk: Unknown</option>
        </select>

        <select
          className="select-pill"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value as 'all' | 'today' | 'week');
            setPage(1);
          }}
          aria-label="Filter by date"
        >
          <option value="all">Date: All dates</option>
          <option value="today">Date: Last 24 hours</option>
          <option value="week">Date: Last 7 days</option>
        </select>

        <select
          className="select-pill"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          aria-label="Sort order"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {/* Table */}
      {pageItems.length === 0 ? (
        <div className="card">
          <p className="muted-copy">No saved investigations match your current filters.</p>
        </div>
      ) : (
        <div className="data-table-card">
          <div className="data-table-head">
            <span>TOKEN</span>
            <span>RISK CLASSIFICATION</span>
            <span>KEY SIGNAL</span>
            <span>CHECKED ({timestampMode})</span>
            <span />
          </div>

          {pageItems.map((item) => (
            <div
              key={item.id}
              className="data-table-row"
              role="button"
              tabIndex={0}
              onClick={() => onSelectToken(item.mint)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectToken(item.mint);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <TokenAvatar symbol={item.symbol} size={36} />
                <div>
                  <div style={{ fontWeight: 500 }}>{item.name}</div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {item.symbol} · Solana
                  </div>
                </div>
              </div>

              <div>
                <StatusBadge status={item.classification} />
              </div>

              <div
                style={{
                  fontSize: 12,
                  color: item.classification === 'high_risk' ? 'var(--danger)' : 'var(--muted)',
                }}
              >
                {item.keySignal}
              </div>

              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                {formatTimestamp(item.checkedUtc, timestampMode, true)}
              </div>

              <ChevronRight size={16} color="#8491A8" />
            </div>
          ))}
        </div>
      )}

      {/* Pagination & disclaimer */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          fontSize: 12,
          color: 'var(--muted)',
        }}
      >
        <span>
          Page {safePage} of {totalPages}
        </span>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="button"
            className="btn-ghost-link"
            disabled={safePage <= 1}
            style={{ opacity: safePage <= 1 ? 0.4 : 1, fontSize: 12 }}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Previous
          </button>
          <button
            type="button"
            className="btn-ghost-link"
            disabled={safePage >= totalPages}
            style={{ opacity: safePage >= totalPages ? 0.4 : 1, fontSize: 12 }}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next →
          </button>
        </div>
      </div>

      <p className="muted-copy" style={{ fontSize: 14 }}>
        Saved snapshots are not live assessments. Reinvestigate a token to check for changes.
      </p>
    </>
  );
}
