import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { MobileBottomNav, MobileTopBar } from './components/layout/MobileChrome';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { HistoryPage } from './pages/HistoryPage';
import { LearnPage } from './pages/LearnPage';
import { SettingsPage } from './pages/SettingsPage';
import { InvestigationReportPage } from './pages/InvestigationReportPage';
import { LoadingPage } from './pages/LoadingPage';
import { ErrorStatePage } from './pages/ErrorStatePage';
import { INITIAL_HISTORY } from './data/mockTokens';
import { investigateToken, type InvestigationResult } from './services/investigationClient';
import type {
  AppSettings,
  HistoryEntry,
  InvestigationErrorKind,
  NavTab,
  ThemeMode,
  TokenReport,
} from './types/tokenguard';

type Screen = 'workspace' | 'loading' | 'report' | 'error';
type ModalTopic = 'privacy' | 'terms' | 'status';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'default',
  saveHistory: true,
  shareAnalytics: false,
  currency: 'USD',
  timestampMode: 'UTC',
  walletConnected: false,
};

const PAGE_LABELS: Record<NavTab, string> = {
  home: 'Workspace / Home',
  history: 'Workspace / Investigation history',
  learn: 'Workspace / Learn centre',
  settings: 'Workspace / Settings',
};

const MODAL_CONTENT: Record<ModalTopic, { title: string; body: string[] }> = {
  privacy: {
    title: 'Privacy',
    body: [
      'This frontend preview does not connect a wallet or request transaction signatures.',
      'When enabled, investigation history is stored locally in this browser. No backend account or remote history service is connected in this phase.',
    ],
  },
  terms: {
    title: 'Important information',
    body: [
      'TokenGuard presents informational signals to support independent research. It does not provide investment advice and does not guarantee that a token is safe.',
      'The current frontend uses illustrative sample data. Do not use preview reports to make financial decisions.',
    ],
  },
  status: {
    title: 'Data source status',
    body: [
      'CoinGecko market data: backend integration pending.',
      'Solana RPC account checks: backend integration pending.',
      'Pool and liquidity verification: backend integration pending.',
      'All sample reports are marked illustrative and are not live assessments.',
    ],
  },
};

function readStoredValue<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [screen, setScreen] = useState<Screen>('workspace');
  const [settings, setSettings] = useState<AppSettings>(() =>
    readStoredValue('tokenguard:settings', DEFAULT_SETTINGS),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStoredValue('tokenguard:history', INITIAL_HISTORY),
  );
  const [report, setReport] = useState<TokenReport | null>(null);
  const [error, setError] = useState<{
    kind: InvestigationErrorKind;
    mint: string;
    partialReport?: TokenReport;
  } | null>(null);
  const [targetMint, setTargetMint] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalTopic | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme as ThemeMode;
    try {
      window.localStorage.setItem('tokenguard:settings', JSON.stringify(settings));
    } catch {
      // Preferences remain available for the current session if storage is unavailable.
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem('tokenguard:history', JSON.stringify(history));
    } catch {
      // History remains available for the current session if storage is unavailable.
    }
  }, [history]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const navigate = (tab: NavTab) => {
    setActiveTab(tab);
    setScreen('workspace');
    setSelectedArticle(null);
    setModal(null);
  };

  const showResult = (result: InvestigationResult) => {
    if (result.ok) {
      setReport(result.report);
      setError(null);
      setScreen('report');

      if (settings.saveHistory) {
        const entry: HistoryEntry = {
          id: `history-${result.report.id}-${Date.now()}`,
          mint: result.report.mint,
          name: result.report.name,
          symbol: result.report.symbol,
          classification: result.report.classification,
          keySignal: result.report.keySignal,
          checkedUtc: result.report.snapshotUtc,
          isIllustrative: result.report.isIllustrative,
        };
        setHistory((current) => [
          entry,
          ...current.filter((item) => item.mint !== entry.mint),
        ]);
      }
      return;
    }

    setError({
      kind: result.error,
      mint: result.mint,
      partialReport: result.partialReport,
    });
    setScreen('error');
  };

  const completeInvestigation = async (input: string) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const result = await investigateToken(input);
    showResult(result);
  };

  const handleInvestigate = (input: string) => {
    const trimmed = input.trim();
    setTargetMint(trimmed);
    setReport(null);
    setError(null);
    setActiveTab('home');
    setScreen('loading');

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void completeInvestigation(trimmed);
    }, 850);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  };

  const renderWorkspace = () => {
    if (screen === 'loading') {
      return (
        <LoadingPage
          targetMint={targetMint}
          onCancel={() => {
            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
            timerRef.current = null;
            setScreen('workspace');
          }}
          onCompleteEarly={() => void completeInvestigation(targetMint)}
        />
      );
    }

    if (screen === 'report' && report) {
      return (
        <InvestigationReportPage
          report={report}
          currency={settings.currency}
          timestampMode={settings.timestampMode}
          onBackHome={() => navigate('home')}
          onReinvestigate={handleInvestigate}
        />
      );
    }

    if (screen === 'error' && error) {
      return (
        <ErrorStatePage
          error={error.kind}
          mint={error.mint}
          partialReport={error.partialReport}
          onRetry={() => handleInvestigate(targetMint)}
          onTrySample={handleInvestigate}
          onViewPartial={(partialReport) => {
            setReport(partialReport);
            setScreen('report');
          }}
          onBackHome={() => navigate('home')}
        />
      );
    }

    switch (activeTab) {
      case 'history':
        return (
          <HistoryPage
            history={history}
            saveHistoryEnabled={settings.saveHistory}
            timestampMode={settings.timestampMode}
            onSelectToken={handleInvestigate}
            onGoHome={() => navigate('home')}
            onGoSettings={() => navigate('settings')}
          />
        );
      case 'learn':
        return (
          <LearnPage
            selectedSlug={selectedArticle}
            onSelectArticle={setSelectedArticle}
            onInvestigateSample={handleInvestigate}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            settings={settings}
            historyCount={history.length}
            onUpdateSettings={updateSettings}
            onClearHistory={() => setHistory([])}
            onInvestigateSample={handleInvestigate}
            onOpenModal={setModal}
          />
        );
      case 'home':
      default:
        return (
          <HomePage
            history={history}
            timestampMode={settings.timestampMode}
            onInvestigate={handleInvestigate}
            onOpenHistory={() => navigate('history')}
            onOpenLearn={(slug) => {
              setActiveTab('learn');
              setSelectedArticle(slug ?? null);
            }}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <Sidebar activeTab={activeTab} onNavigate={navigate} />
      <MobileTopBar onNavigate={navigate} />

      <main className="main-workspace">
        <div className="workspace-inner">
          <TopBar
            crumb={screen === 'workspace' ? PAGE_LABELS[activeTab] : 'Workspace / Token investigation'}
          />
          {renderWorkspace()}
          <Footer onOpenModal={setModal} />
        </div>
      </main>

      <MobileBottomNav activeTab={activeTab} onNavigate={navigate} />

      {modal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-heading">
              <h2 id="modal-title" className="section-title">{MODAL_CONTENT[modal].title}</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X size={18} />
              </button>
            </div>
            {MODAL_CONTENT[modal].body.map((paragraph) => (
              <p className="muted-copy" key={paragraph}>{paragraph}</p>
            ))}
            <div className="modal-actions">
              <button type="button" className="btn-primary btn-primary-md" onClick={() => setModal(null)}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
