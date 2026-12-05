import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { shortenMint } from '../utils/formatters';

interface LoadingPageProps {
  targetMint: string;
  onCancel: () => void;
  onCompleteEarly: () => void;
}

const STEPS = [
  {
    code: '01',
    title: 'Validate mint address',
    description: 'Confirm the address format and supported Solana mint account.',
  },
  {
    code: '02',
    title: 'Collect market data',
    description: 'Collect available prices, pools, trades and history from CoinGecko API.',
  },
  {
    code: '03',
    title: 'Verify on-chain accounts',
    description: 'Read mint permissions and token accounts via Solana RPC.',
  },
  {
    code: '04',
    title: 'Analyse evidence',
    description: 'Classify observed risks and mark unverified checks as unknown.',
  },
];

export function LoadingPage({ targetMint, onCancel, onCompleteEarly }: LoadingPageProps) {
  const [completedCount, setCompletedCount] = useState(1);

  useEffect(() => {
    const t1 = window.setTimeout(() => setCompletedCount(2), 380);
    const t2 = window.setTimeout(() => setCompletedCount(3), 780);
    const t3 = window.setTimeout(() => setCompletedCount(4), 1120);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [targetMint]);

  const progressPct = Math.min(100, (completedCount / STEPS.length) * 100);

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="overline">WORKSPACE / INVESTIGATION</span>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h1 className="page-title">Token investigation</h1>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>
            Running read-only checks…
          </span>
        </div>
      </div>

      <div className="grid-loading">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h2 className="section-title">Investigation progress</h2>
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--primary)' }}>
              {completedCount} of {STEPS.length} steps complete
            </span>
          </div>

          <div
            style={{
              width: '100%',
              height: 6,
              borderRadius: 3,
              background: 'var(--border)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: 'var(--primary)',
                transition: 'width 0.3s ease',
              }}
            />
          </div>

          {STEPS.map((step, idx) => {
            const isDone = idx < completedCount;
            const isActive = idx === completedCount;
            return (
              <div key={step.code}>
                <hr className="divider" style={{ marginBottom: 16 }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    className="mono"
                    style={{
                      minWidth: 30,
                      height: 29,
                      borderRadius: 6,
                      background: 'var(--bg)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      color: isDone
                        ? 'var(--success)'
                        : isActive
                        ? 'var(--primary)'
                        : 'var(--muted)',
                    }}
                  >
                    {isDone ? '✓' : step.code}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text)' }}>
                      {step.title}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>{step.description}</div>
                  </div>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: isDone
                        ? 'var(--success)'
                        : isActive
                        ? 'var(--primary)'
                        : 'var(--muted)',
                    }}
                  >
                    {isDone ? 'Complete' : isActive ? 'In progress' : 'Queued'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 className="section-title">Token under review</h3>
          <div>
            <div style={{ fontSize: 14 }}>Solana Token Mint</div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
              {shortenMint(targetMint)}
            </div>
          </div>

          <hr className="divider" />

          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--warning)' }}>
            Read-only inspection · no wallet signature
          </span>

          <p className="muted-copy" style={{ fontSize: 13 }}>
            An incomplete check is never treated as a pass. Unverified fields are marked Unknown.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" onClick={onCompleteEarly}>
              <span>View report</span>
              <ArrowRight size={16} />
            </button>
            <button type="button" className="btn-ghost-link" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
