import { AlertTriangle, HelpCircle, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import type { InvestigationErrorKind, TokenReport } from '../types/tokenguard';
import { AURORA_MINT, LUMEN_MINT } from '../data/mockTokens';
import { StatusBadge } from '../components/ui/StatusBadge';

interface ErrorStatePageProps {
  error: InvestigationErrorKind;
  mint: string;
  partialReport?: TokenReport;
  onRetry: () => void;
  onTrySample: (mint: string) => void;
  onViewPartial?: (report: TokenReport) => void;
  onBackHome: () => void;
}

const ERROR_COPY: Record<
  InvestigationErrorKind,
  {
    overline: string;
    glyph: string;
    title: string;
    description: string;
    primaryCta: string;
    outcomeTitle: string;
    outcomeBody: string;
    showUnknownBadge?: boolean;
  }
> = {
  invalid_address: {
    overline: 'INPUT VALIDATION',
    glyph: '!',
    title: 'Enter a valid mint address',
    description:
      'This input is not a valid Solana mint address. Check for missing characters or extra spaces, then paste the mint address again.',
    primaryCta: 'Back to token search',
    outcomeTitle: 'Validation stopped',
    outcomeBody: 'Address format did not pass validation. Market and on-chain checks were not started.',
  },
  unsupported_token: {
    overline: 'NETWORK & PROGRAM',
    glyph: '△',
    title: 'This token is not supported',
    description:
      'TokenGuard could not read this account as a supported Solana token mint. Make sure the address is a mint, not a wallet or pool address.',
    primaryCta: 'Investigate another token',
    outcomeTitle: 'Account could not be evaluated',
    outcomeBody: 'No risk classification was assigned. An unsupported token is not necessarily unsafe.',
  },
  not_found: {
    overline: 'ON-CHAIN LOOKUP',
    glyph: '?',
    title: 'Token mint not found',
    description:
      'Solana RPC did not return a mint account for this address. Confirm the mint address and selected network before retrying.',
    primaryCta: 'Search another address',
    outcomeTitle: 'No mint account returned',
    outcomeBody: 'No market or security classification can be inferred from a missing account.',
  },
  api_unavailable: {
    overline: 'SOURCE AVAILABILITY',
    glyph: '!',
    title: 'A data source is unavailable',
    description:
      'The investigation could not reach a required provider. Retry without changing your address, or open a saved report for historical context.',
    primaryCta: 'Retry investigation',
    outcomeTitle: 'Source request failed',
    outcomeBody: 'No current report was produced. A saved report does not reflect current conditions.',
  },
  partial_data: {
    overline: 'INCOMPLETE EVIDENCE',
    glyph: '?',
    title: 'Some checks are incomplete',
    description:
      'Solana RPC returned mint permissions in this example, but market and pool data were not available. The report marks unsupported conclusions as Unknown.',
    primaryCta: 'Open partial report',
    outcomeTitle: 'See what was verified',
    outcomeBody:
      'Available: mint and freeze permissions. Unknown: pricing, market history and pool liquidity.',
    showUnknownBadge: true,
  },
};

export function ErrorStatePage({
  error,
  mint,
  partialReport,
  onRetry,
  onTrySample,
  onViewPartial,
  onBackHome,
}: ErrorStatePageProps) {
  const cfg = ERROR_COPY[error];

  const handlePrimary = () => {
    if (error === 'api_unavailable') {
      onRetry();
    } else if (error === 'partial_data' && partialReport && onViewPartial) {
      onViewPartial(partialReport);
    } else {
      onBackHome();
    }
  };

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
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            Input: <span className="mono">{mint}</span>
          </span>
        </div>
      </div>

      <div className="grid-recovery">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 44,
                borderRadius: 8,
                background: 'var(--bg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: error === 'invalid_address' || error === 'api_unavailable' ? 'var(--danger)' : 'var(--warning)',
              }}
            >
              {error === 'invalid_address' || error === 'api_unavailable' ? (
                <ShieldAlert size={20} />
              ) : error === 'not_found' || error === 'partial_data' ? (
                <HelpCircle size={20} />
              ) : (
                <AlertTriangle size={20} />
              )}
            </div>
            <span
              className="mono"
              style={{
                fontSize: 11,
                color: error === 'partial_data' ? 'var(--muted)' : 'var(--warning)',
              }}
            >
              {cfg.overline}
            </span>
          </div>

          <h2 className="page-title">{cfg.title}</h2>
          <p className="muted-copy" style={{ fontSize: 14 }}>
            {cfg.description}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <button type="button" className="btn-primary btn-primary-md" onClick={handlePrimary}>
              {error === 'api_unavailable' ? <RefreshCw size={15} /> : <Search size={15} />}
              <span>{cfg.primaryCta}</span>
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => onTrySample(error === 'partial_data' ? LUMEN_MINT : AURORA_MINT)}
            >
              Try AURORA sample
            </button>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h3 className="section-title">{cfg.outcomeTitle}</h3>
            {cfg.showUnknownBadge && <StatusBadge status="unknown" />}
          </div>
          <p className="muted-copy" style={{ fontSize: 14 }}>
            {cfg.outcomeBody}
          </p>
          <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
            RECOVERY STATE
          </span>
        </div>
      </div>
    </>
  );
}
