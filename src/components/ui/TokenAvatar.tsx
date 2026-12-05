interface TokenAvatarProps {
  symbol: string;
  size?: number;
}

const PALETTE: Record<string, { bg: string; fg: string; ring: string }> = {
  AURA: { bg: '#1B1838', fg: '#8B7CFF', ring: '#8B7CFF' },
  LMN: { bg: '#10292A', fg: '#39D6B0', ring: '#39D6B0' },
  NOVA: { bg: '#2E1620', fg: '#F06473', ring: '#F06473' },
};

export function TokenAvatar({ symbol, size = 36 }: TokenAvatarProps) {
  const key = symbol.toUpperCase();
  const colors = PALETTE[key] ?? { bg: '#1A2338', fg: '#E7ECF5', ring: '#263149' };
  const fontSize = Math.round(size * 0.34);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size >= 48 ? 12 : 10,
        background: colors.bg,
        border: `1px solid ${colors.ring}`,
        color: colors.fg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-mono)',
        fontWeight: 600,
        fontSize,
        flexShrink: 0,
        letterSpacing: '-0.02em',
      }}
      aria-hidden="true"
    >
      {key.slice(0, 2)}
    </div>
  );
}
