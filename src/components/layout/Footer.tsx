interface FooterProps {
  onOpenModal?: (topic: 'privacy' | 'terms' | 'status') => void;
}

export function Footer({ onOpenModal }: FooterProps) {
  return (
    <footer className="workspace-footer">
      <hr className="divider" />
      <div className="footer-row">
        <span>TokenGuard provides information, not financial advice or a guarantee of safety.</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            className="btn-ghost-link"
            style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 400 }}
            onClick={() => onOpenModal?.('privacy')}
          >
            Privacy
          </button>
          <span>·</span>
          <button
            type="button"
            className="btn-ghost-link"
            style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 400 }}
            onClick={() => onOpenModal?.('terms')}
          >
            Terms
          </button>
          <span>·</span>
          <button
            type="button"
            className="btn-ghost-link"
            style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 400 }}
            onClick={() => onOpenModal?.('status')}
          >
            Status ↗
          </button>
        </div>
      </div>
    </footer>
  );
}
