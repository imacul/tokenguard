import { useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, ChevronRight, Search, Shield } from 'lucide-react';
import type { HistoryEntry, TimestampMode } from '../types/tokenguard';
import { AURORA_MINT, LUMEN_MINT, NOVA_MINT } from '../data/mockTokens';
import { formatTimestamp } from '../utils/formatters';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TokenAvatar } from '../components/ui/TokenAvatar';

interface HomePageProps {
  history: HistoryEntry[];
  timestampMode: TimestampMode;
  onInvestigate: (addressOrPreset: string) => void;
  onOpenHistory: () => void;
  onOpenLearn: (slug?: string) => void;
}

export function HomePage({
  history,
  timestampMode,
  onInvestigate,
  onOpenHistory,
  onOpenLearn,
}: HomePageProps) {
  const [address, setAddress] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onInvestigate(address);
  };

  const recentRows = history.slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div className="hero-intro-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <span className="overline overline-lg">SOLANA TOKEN INTELLIGENCE</span>
            <h1 className="display-title">
              Understand before
              <br />
              you interact.
            </h1>
            <p className="muted-copy" style={{ fontSize: 16, maxWidth: 600 }}>
              See the signals. Understand the risks. Investigate any Solana token with clear,
              evidence-based intelligence — before connecting your wallet.
            </p>
            <div className="hero-benefits">
              <span style={{ color: 'var(--success)' }}>✓ No wallet connection</span>
              <span style={{ color: 'var(--muted)' }}>✓ Evidence, not predictions</span>
            </div>
          </div>

          <div className="card desktop-only" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>A clearer picture of risk</span>
              <Shield size={18} color="#8B7CFF" />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span className="muted-copy">Contract permissions</span>
              <span style={{ color: 'var(--success)' }}>2 checks passed</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span className="muted-copy">Liquidity &amp; ownership</span>
              <span style={{ color: 'var(--warning)' }}>Concentration warning</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span className="muted-copy">Market context</span>
              <span className="muted-copy">7-day OHLC snapshot</span>
            </div>

            <hr className="divider" />

            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              One report. Every important signal.
            </span>
          </div>
        </div>

        {/* Search Card */}
        <form
          onSubmit={handleSubmit}
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Start with a token address</h2>

          <div className="search-action-row" style={{ display: 'flex', gap: 12 }}>
            <div className="input-box">
              <Search size={18} color="#8491A8" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Paste a Solana token mint address"
                aria-label="Solana token mint address"
              />
            </div>
            <button type="submit" className="btn-primary">
              <span>Investigate Token</span>
              <ArrowRight size={16} />
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: 12,
              color: 'var(--muted)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span>Use the mint address, not a wallet address. · Try an illustrative report:</span>
              <button
                type="button"
                className="btn-ghost-link"
                style={{ fontSize: 12 }}
                onClick={() => onInvestigate(AURORA_MINT)}
              >
                AURORA ↗
              </button>
              <button
                type="button"
                className="btn-ghost-link"
                style={{ fontSize: 12 }}
                onClick={() => onInvestigate(LUMEN_MINT)}
              >
                LUMEN ↗
              </button>
              <button
                type="button"
                className="btn-ghost-link"
                style={{ fontSize: 12 }}
                onClick={() => onInvestigate(NOVA_MINT)}
              >
                NOVA ↗
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className="mono" style={{ fontSize: 10 }}>
                TEST STATES:
              </span>
              {[
                { label: 'Invalid', preset: 'bad-address' },
                { label: 'Unsupported', preset: 'demo:unsupported' },
                { label: 'Not found', preset: 'demo:not-found' },
                { label: 'Partial', preset: 'demo:partial' },
                { label: 'API down', preset: 'demo:api-unavailable' },
              ].map((s) => (
                <button
                  key={s.preset}
                  type="button"
                  onClick={() => onInvestigate(s.preset)}
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    color: 'var(--muted)',
                    fontSize: 11,
                    padding: '2px 8px',
                    cursor: 'pointer',
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>

      {/* Recently investigated */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <h2 className="section-title-lg">Recently investigated</h2>
          <button type="button" className="btn-ghost-link" onClick={onOpenHistory}>
            View history →
          </button>
        </div>

        {recentRows.length === 0 ? (
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <p className="muted-copy">
              No saved investigations yet. Run an investigation or enable history in Settings.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onInvestigate(AURORA_MINT)}
            >
              Try AURORA sample
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="data-table-card desktop-only">
              <div className="data-table-head">
                <span>TOKEN</span>
                <span>RISK CLASSIFICATION</span>
                <span>KEY SIGNAL</span>
                <span>CHECKED ({timestampMode})</span>
                <span />
              </div>

              {recentRows.map((item) => (
                <div
                  key={item.id}
                  className="data-table-row"
                  role="button"
                  tabIndex={0}
                  onClick={() => onInvestigate(item.mint)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onInvestigate(item.mint);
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

            {/* Mobile Card List */}
            <div className="card mobile-only" style={{ padding: 16 }}>
              {recentRows.map((item, idx) => (
                <div key={item.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onInvestigate(item.mint)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onInvestigate(item.mint);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '10px 0',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <TokenAvatar symbol={item.symbol} size={34} />
                      <div>
                        <div style={{ fontWeight: 500 }}>{item.name}</div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {item.symbol} · {item.keySignal}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={item.classification} />
                  </div>
                  {idx < recentRows.length - 1 && <hr className="divider" />}
                </div>
              ))}
            </div>
          </>
        )}

        <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>
          Illustrative investigations from 18 Feb 2025 (UTC). These results do not reflect current
          token conditions.
        </p>
      </section>

      {/* Security education */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <h2 className="section-title-lg">Know what you’re looking at</h2>
          <button
            type="button"
            className="btn-ghost-link"
            style={{ fontWeight: 400 }}
            onClick={() => onOpenLearn()}
          >
            Explore the learning center ↗
          </button>
        </div>

        <div className="grid-3">
          {[
            {
              num: '01',
              title: 'Who has control?',
              body: 'Mint and freeze authorities can change supply or restrict transfers. Know which permissions remain active.',
              cta: 'Understand authorities →',
              slug: 'mint-authority',
              icon: Shield,
            },
            {
              num: '02',
              title: 'Can you exit?',
              body: 'Liquidity depth and ownership concentration help reveal how difficult it may be to sell a position.',
              cta: 'Read liquidity signals →',
              slug: 'liquidity',
              icon: ArrowRight,
            },
            {
              num: '03',
              title: 'What’s still unknown?',
              body: 'Missing or unverified data is not a pass. Learn how to weigh incomplete evidence before you act.',
              cta: 'Make sense of uncertainty →',
              slug: 'common-solana-risks',
              icon: BookOpen,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.num}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--primary)' }}>
                      {card.num}
                    </span>
                    <Icon size={18} color="#8B7CFF" />
                  </div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{card.title}</h3>
                  <p className="muted-copy" style={{ fontSize: 13 }}>
                    {card.body}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-ghost-link"
                  style={{ fontSize: 12 }}
                  onClick={() => onOpenLearn(card.slug)}
                >
                  {card.cta}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
