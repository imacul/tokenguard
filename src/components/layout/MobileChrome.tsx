import { BookOpen, History, Home, Settings } from 'lucide-react';
import type { NavTab } from '../../types/tokenguard';

interface MobileChromeProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
}

const MOBILE_TABS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'history', label: 'History', icon: History },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function MobileTopBar({ onNavigate }: { onNavigate: (tab: NavTab) => void }) {
  return (
    <header className="mobile-top-bar">
      <button type="button" className="brand-row" onClick={() => onNavigate('home')}>
        <span className="brand-mark" style={{ width: 34, height: 34, padding: 0, overflow: 'hidden', background: 'transparent' }}>
          <img src="/emor-mark.svg" alt="" width="34" height="34" />
        </span>
        <span className="brand-wordmark" style={{ fontSize: 18 }}>Emor</span>
      </button>
      <span style={{ color: 'var(--success)', fontSize: 12, fontWeight: 500 }}>● Solana Mainnet</span>
    </header>
  );
}

export function MobileBottomNav({ activeTab, onNavigate }: MobileChromeProps) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {MOBILE_TABS.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" className={`mobile-tab-btn ${activeTab === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
          <Icon size={18} strokeWidth={1.8} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
