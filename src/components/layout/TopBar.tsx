interface TopBarProps {
  crumb: string;
  rightLabel?: string;
}

export function TopBar({ crumb, rightLabel = 'Illustrative workspace · not live' }: TopBarProps) {
  return (
    <div className="top-bar">
      <span className="top-bar-crumb">{crumb}</span>
      <div className="top-bar-meta">
        <span className="top-bar-pill-warn">◉ {rightLabel}</span>
        <span className="top-bar-pill-muted">Read-only · No wallet required</span>
      </div>
    </div>
  );
}
