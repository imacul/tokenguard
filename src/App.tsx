import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import posthog from 'posthog-js';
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
import { investigateToken, type InvestigationResult } from './services/investigationClient';
import { investigateWallet, type WalletInvestigation } from './services/walletInvestigationClient';
import { WalletInvestigationPage } from './pages/WalletInvestigationPage';
import type {
  AppSettings,
  HistoryEntry,
  InvestigationErrorKind,
  NavTab,
  TokenReport,
} from './types/tokenguard';

type Screen = 'workspace' | 'loading' | 'report' | 'wallet-report' | 'error';
type ModalTopic = 'privacy' | 'terms' | 'status';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'default',
  saveHistory: true,
  shareAnalytics: false,
  currency: 'USD',
  timestampMode: 'Local',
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
      'Emor presents informational signals to support independent research. It does not provide investment advice and does not guarantee that a token is safe.',
      'Reports contain provider-returned evidence and may be incomplete. Missing evidence is not a safety signal.',
    ],
  },
  status: {
    title: 'Data source status',
    body: [
      'Solana mint and supply checks: live RPC integration.',
      'Market context: CoinGecko integration; unavailable fields remain blank.',
      'Token investigations inspect token-level evidence; wallet holdings are a separate, user-initiated investigation.',
      'Reports are read-only snapshots and are not safety certifications.',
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
  const [settings, setSettings] = useState<AppSettings>(() => {
    const stored = readStoredValue<AppSettings>('tokenguard:settings', DEFAULT_SETTINGS);
    return { ...stored, timestampMode: stored.timestampMode === 'UTC' ? 'Local' : stored.timestampMode };
  });
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStoredValue<HistoryEntry[]>('tokenguard:history', []).filter((item) => !item.isIllustrative),
  );
  const [report, setReport] = useState<TokenReport | null>(null);
  const [walletReport, setWalletReport] = useState<WalletInvestigation | null>(null);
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
    document.documentElement.dataset.theme = settings.theme;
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
      posthog.capture('token_investigation_completed', {
        symbol: result.report.symbol,
        classification: result.report.classification,
        is_partial: Boolean(result.report.isPartial),
        evaluated_checks: result.report.evaluatedChecks,
        high_risk_count: result.report.counts.highRisk,
        warning_count: result.report.counts.warning,
        unknown_count: result.report.counts.unknown,
      });
      posthog.logger.info('token investigation completed', {
        classification: result.report.classification,
        is_partial: Boolean(result.report.isPartial),
      });
      setReport(result.report);
      setError(null);
      setScreen('report');

      if (settings.saveHistory) {
        const entry: HistoryEntry = {
          id: `history-${result.report.id}-${Date.now()}`,
          mint: result.report.mint,
          name: result.report.name,
          symbol: result.report.symbol,
          imageUrl: result.report.imageUrl ?? null,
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

    posthog.capture('token_investigation_failed', { error_kind: result.error });
    posthog.logger.warn('token investigation failed', { error_kind: result.error });
    setError({
      kind: result.error,
      mint: result.mint,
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

  const handleInvestigateWallet = async (wallet: string, mint?: string) => {
    setReport(null);
    setWalletReport(null);
    setError(null);
    setActiveTab('home');
    setScreen('workspace');
    posthog.capture('wallet_investigation_started', { has_mint_filter: Boolean(mint?.trim()) });
    try {
      const result = await investigateWallet(wallet, mint);
      posthog.capture('wallet_investigation_completed', {
        account_count: result.accountCount,
        finding_count: result.findings.length,
        assessment_level: result.assessment.level,
        has_mint_filter: Boolean(result.filterMint),
      });
      setWalletReport(result);
      setScreen('wallet-report');
    } catch (error) {
      posthog.capture('wallet_investigation_failed');
      posthog.logger.error('wallet investigation failed');
      window.alert(error instanceof Error ? error.message : 'Wallet investigation failed.');
      setScreen('workspace');
    }
  };

  const handleInvestigate = (input: string) => {
    const trimmed = input.trim();
    posthog.capture('token_investigation_started');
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

  const openArticle = (slug: string | null) => {
    if (slug) posthog.capture('learn_article_opened', { slug });
    setSelectedArticle(slug);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    Object.entries(patch).forEach(([setting, value]) => {
      posthog.capture('setting_changed', { setting, value });
    });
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

    if (screen === 'wallet-report' && walletReport) {
      return <WalletInvestigationPage report={walletReport} onBack={() => { setWalletReport(null); setScreen('workspace'); }} />;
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
            onSelectArticle={openArticle}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            settings={settings}
            historyCount={history.length}
            onUpdateSettings={updateSettings}
            onClearHistory={() => {
              posthog.capture('history_cleared', { cleared_count: history.length });
              setHistory([]);
            }}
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
            onInvestigateWallet={handleInvestigateWallet}
            onOpenHistory={() => navigate('history')}
            onOpenLearn={(slug) => {
              setActiveTab('learn');
              openArticle(slug ?? null);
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
            crumb={screen === 'workspace' ? PAGE_LABELS[activeTab] : screen === 'wallet-report' ? 'Workspace / Wallet investigation' : 'Workspace / Token investigation'}
            rightLabel={screen === 'report' ? 'Live investigation' : 'Read-only workspace'}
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
