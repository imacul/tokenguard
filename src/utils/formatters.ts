import type { DisplayCurrency, TimestampMode, TokenReport } from '../types/tokenguard';

const CURRENCY_RATE: Record<DisplayCurrency, { symbol: string; factor: number }> = {
  USD: { symbol: '$', factor: 1 },
  EUR: { symbol: '€', factor: 0.92 },
  SOL: { symbol: '◎', factor: 0.0056 },
};

export function formatCompactCurrency(amountUsd: number, currency: DisplayCurrency): string {
  const { symbol, factor } = CURRENCY_RATE[currency];
  const val = amountUsd * factor;
  if (val >= 1_000_000) return `${symbol}${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${symbol}${(val / 1_000).toFixed(1)}K`;
  return `${symbol}${val.toFixed(2)}`;
}

export function formatPrice(priceUsd: number, currency: DisplayCurrency): string {
  const { symbol, factor } = CURRENCY_RATE[currency];
  const val = priceUsd * factor;
  if (val < 0.01) return `${symbol}${val.toFixed(5)}`;
  if (val < 1) return `${symbol}${val.toFixed(4)}`;
  return `${symbol}${val.toFixed(2)}`;
}

export function formatTradeValue(amountUsd: number, currency: DisplayCurrency): string {
  const { symbol, factor } = CURRENCY_RATE[currency];
  const val = amountUsd * factor;
  return `${symbol}${val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTimestamp(iso: string, mode: TimestampMode, short = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;

  if (mode === 'UTC') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(d.getUTCDate()).padStart(2, '0');
    const mon = months[d.getUTCMonth()];
    const year = d.getUTCFullYear();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    if (short) return `${day} ${mon} · ${hh}:${mm}:${ss}`;
    return `${day} ${mon} ${year}, ${hh}:${mm}:${ss} UTC`;
  }

  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: short ? undefined : 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatTimeOnly(iso: string, mode: TimestampMode): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (mode === 'UTC') {
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss} UTC`;
  }
  return d.toLocaleTimeString('en-GB', { hour12: false });
}

export function shortenMint(mint: string): string {
  if (mint.length <= 14) return mint;
  return `${mint.slice(0, 8)}…${mint.slice(-5)}`;
}

export function downloadReportJson(report: TokenReport): void {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tokenguard-${report.symbol.toLowerCase()}-${report.mint.slice(0, 8)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
