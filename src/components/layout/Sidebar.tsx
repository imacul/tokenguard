import { BookOpen, History, Home, Settings, Shield } from 'lucide-react';
import type { NavTab } from '../../types/tokenguard';

interface SidebarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'history', label: 'History', icon: History },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activeTab, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <button type="button" className="brand-row" onClick={() => onNavigate('home')}>
        <span className="brand-mark" style={{ width: 34, height: 34, padding: 0, overflow: 'hidden', background: 'transparent' }}>
          <img src="/emor-mark.svg" alt="" width="34" height="34" />
        </span>
        <span className="brand-wordmark">Emor</span>
      </button>

      <div className="network-pill">
        <span className="network-dot" aria-hidden="true">●</span>
        <span>Solana Mainnet</span>
      </div>

      <nav className="nav-list">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={`nav-item ${activeTab === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-reminder">
        <Shield size={18} color="#22E6D2" strokeWidth={1.8} />
        <div className="sidebar-reminder-title">Confidence, not certainty.</div>
        <p className="sidebar-reminder-body">Every interaction carries risk. Always do your own research.</p>
      </div>

      <div className="sidebar-workspace-meta">
        <span className="sidebar-workspace-overline">EMOR WORKSPACE</span>
        <span className="sidebar-workspace-sub">Live, read-only analysis</span>
      </div>
    </aside>
  );
}
