import type { RiskClassification } from '../../types/tokenguard';

interface StatusBadgeProps {
  status: RiskClassification;
  label?: string;
}

const CONFIG: Record<RiskClassification, { glyph: string; defaultLabel: string; cls: string }> = {
  high_risk: {
    glyph: '!',
    defaultLabel: 'High Risk',
    cls: 'status-high-risk',
  },
  warning: {
    glyph: '△',
    defaultLabel: 'Warning',
    cls: 'status-warning',
  },
  no_issue: {
    glyph: '✓',
    defaultLabel: 'No Issue Detected',
    cls: 'status-no-issue',
  },
  unknown: {
    glyph: '?',
    defaultLabel: 'Unknown',
    cls: 'status-unknown',
  },
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const cfg = CONFIG[status];
  return (
    <span className={`status-badge ${cfg.cls}`}>
      <span className="status-badge-glyph" aria-hidden="true">
        {cfg.glyph}
      </span>
      <span>{label ?? cfg.defaultLabel}</span>
    </span>
  );
}
