import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { AppSettings, DisplayCurrency, ThemeMode, TimestampMode } from '../types/tokenguard';

interface SettingsPageProps {
  settings: AppSettings;
  historyCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onOpenModal: (topic: 'privacy' | 'terms' | 'status') => void;
}

export function SettingsPage({
  settings,
  historyCount,
  onUpdateSettings,
  onClearHistory,
  onOpenModal,
}: SettingsPageProps) {
  const [clearedMsg, setClearedMsg] = useState(false);

  const handleClear = () => {
    onClearHistory();
    setClearedMsg(true);
    window.setTimeout(() => setClearedMsg(false), 2000);
  };

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="overline">WORKSPACE / SETTINGS</span>
        <h1 className="page-title">Settings</h1>
        <p className="muted-copy">
          Configure display currency, timestamp formatting, and local privacy preferences.
        </p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Appearance */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="section-title">Appearance</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Theme</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Dark interface tuned for high-contrast evidence reading
                </div>
              </div>
              <select
                className="select-pill-sm"
                value={settings.theme}
                onChange={(e) => onUpdateSettings({ theme: e.target.value as ThemeMode })}
                aria-label="Theme selection"
              >
                <option value="default">Navy Slate (Default)</option>
                <option value="midnight">Midnight</option>
              </select>
            </div>
          </div>

          {/* Privacy */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="section-title">Privacy</h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Save investigation history</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Store investigated token snapshots locally in your browser
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.saveHistory}
                className={`toggle-track ${settings.saveHistory ? 'on' : ''}`}
                onClick={() => onUpdateSettings({ saveHistory: !settings.saveHistory })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <hr className="divider" />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Share usage analytics</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Optional usage metrics: screen visits, investigation outcomes and referral sources. Uses a random visitor ID; never sends wallet addresses or search inputs.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.shareAnalytics}
                className={`toggle-track ${settings.shareAnalytics ? 'on' : ''}`}
                onClick={() => onUpdateSettings({ shareAnalytics: !settings.shareAnalytics })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <hr className="divider" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Allow masked session replay</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Optional recording of navigation and interactions. Text, inputs, reports and history are hidden. Approximately 20% of consenting visits are selected. Turn off anytime.</div>
              </div>
              <button type="button" role="switch" aria-label="Allow masked session replay" aria-checked={settings.shareReplay === true} className={`toggle-track ${settings.shareReplay ? 'on' : ''}`} onClick={() => onUpdateSettings({ shareReplay: !settings.shareReplay })}><span className="toggle-thumb" /></button>
            </div>

            <hr className="divider" />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Clear saved history</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {clearedMsg
                    ? 'Saved history cleared.'
                    : `${historyCount} saved ${historyCount === 1 ? 'report' : 'reports'} in local storage`}
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary"
                disabled={historyCount === 0}
                style={{ opacity: historyCount === 0 ? 0.5 : 1 }}
                onClick={handleClear}
              >
                <Trash2 size={14} />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Wallet connection */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="section-title">Wallet connection</h2>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 260px' }}>
                <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>Not connected</div>
                <div className="muted-copy" style={{ fontSize: 13 }}>
                  Optional and not required for investigations. Viewing reports does not request a
                  signature.
                </div>
              </div>
            </div>
          </div>

          {/* Data preferences */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="section-title">Data preferences</h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Display currency</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Currency used for prices, liquidity, and market cap
                </div>
              </div>
              <select
                className="select-pill-sm"
                value={settings.currency}
                onChange={(e) => onUpdateSettings({ currency: e.target.value as DisplayCurrency })}
                aria-label="Display currency"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="SOL">SOL</option>
              </select>
            </div>

            <hr className="divider" />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Timestamp display</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Timezone format across reports and history
                </div>
              </div>
              <select
                className="select-pill-sm"
                value={settings.timestampMode}
                onChange={(e) =>
                  onUpdateSettings({ timestampMode: e.target.value as TimestampMode })
                }
                aria-label="Timestamp display"
              >
                <option value="UTC">UTC</option>
                <option value="Local">Local</option>
              </select>
            </div>

            <hr className="divider" />

            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>Live data availability</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                Reports use live provider responses. Any unavailable fields are labelled as unavailable.
              </div>
            </div>
          </div>

          {/* About Emor */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="section-title">About Emor</h2>
            <p className="muted-copy">
              Emor is Solana security intelligence for making informed decisions. Reports describe observed
              evidence, not a guarantee of safety.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12, color: 'var(--primary)' }}>
              <button type="button" className="btn-ghost-link" style={{ fontSize: 12 }} onClick={() => onOpenModal('privacy')}>
                Privacy policy ↗
              </button>
              <span>·</span>
              <button type="button" className="btn-ghost-link" style={{ fontSize: 12 }} onClick={() => onOpenModal('terms')}>
                Terms ↗
              </button>
              <span>·</span>
              <button type="button" className="btn-ghost-link" style={{ fontSize: 12 }} onClick={() => onOpenModal('status')}>
                Data sources ↗
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
