import { useState } from 'react';
import type { ChartRange, DisplayCurrency, PricePoint } from '../../types/tokenguard';
import { formatPrice } from '../../utils/formatters';

interface PriceHistoryChartProps {
  series: Record<ChartRange, PricePoint[]>;
  change7dPct: number;
  currency: DisplayCurrency;
}

const RANGES: ChartRange[] = ['1H', '24H', '7D', '30D', 'ALL'];

export function PriceHistoryChart({ series, change7dPct, currency }: PriceHistoryChartProps) {
  const [range, setRange] = useState<ChartRange>('7D');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = series[range] ?? series['7D'];
  const prices = points.map((p) => p.priceUsd);
  const rawMin = Math.min(...prices);
  const rawMax = Math.max(...prices);
  const pad = Math.max((rawMax - rawMin) * 0.15, rawMax * 0.02);
  const minPrice = rawMin - pad;
  const maxPrice = rawMax + pad;

  const width = 584;
  const height = 186;
  const padTop = 10;
  const padBottom = 14;
  const chartH = height - padTop - padBottom;

  const coords = points.map((pt, i) => {
    const x = points.length === 1 ? width / 2 : (i / (points.length - 1)) * width;
    const ratio = maxPrice === minPrice ? 0.5 : (pt.priceUsd - minPrice) / (maxPrice - minPrice);
    const y = padTop + (1 - ratio) * chartH;
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  const yTicks = [0, 0.33, 0.66, 1].map((t) => {
    const val = maxPrice - t * (maxPrice - minPrice);
    const y = padTop + t * chartH;
    return { y, label: formatPrice(val, currency) };
  });

  const isPositive = change7dPct >= 0;
  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h3 className="card-title">Price history</h3>
        <span
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: isPositive ? 'var(--success)' : 'var(--danger)',
          }}
        >
          {isPositive ? `+${change7dPct.toFixed(2)}%` : `${change7dPct.toFixed(2)}%`} this week
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 16, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRange(r);
                setHoverIdx(null);
              }}
              style={{
                background: 'transparent',
                border: 0,
                padding: 0,
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 11,
                fontWeight: range === r ? 600 : 400,
                color: range === r ? 'var(--primary)' : 'var(--muted)',
              }}
            >
              {r}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 11, color: 'var(--primary)' }}>
          {hovered ? `${hovered.label}: ${formatPrice(hovered.priceUsd, currency)}` : `${range} selected`}
        </span>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'var(--muted)',
            paddingBottom: 22,
            minWidth: 56,
          }}
        >
          {yTicks.map((tick, idx) => (
            <span key={idx}>{tick.label}</span>
          ))}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: '100%', height: 186, display: 'block', overflow: 'visible' }}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B7CFF" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#8B7CFF" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {yTicks.map((tick, idx) => (
              <line
                key={idx}
                x1={0}
                x2={width}
                y1={tick.y}
                y2={tick.y}
                stroke="#263149"
                strokeWidth="1"
              />
            ))}

            <path d={areaPath} fill="url(#priceAreaGrad)" />
            <path d={linePath} fill="none" stroke="#8B7CFF" strokeWidth="2.2" strokeLinejoin="round" />

            {coords.map((c, idx) => (
              <g key={idx}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={hoverIdx === idx ? 5 : 3}
                  fill={hoverIdx === idx ? '#E7ECF5' : '#8B7CFF'}
                  stroke="#0B1020"
                  strokeWidth="1.5"
                />
                <rect
                  x={Math.max(0, c.x - width / (coords.length * 2))}
                  y={0}
                  width={width / coords.length}
                  height={height}
                  fill="transparent"
                  style={{ cursor: 'crosshair' }}
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            ))}
          </svg>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 6,
              fontFamily: 'var(--font-mono)',
              fontSize: 9,
              color: 'var(--muted)',
            }}
          >
            {coords.map((c, idx) => (
              <span key={idx}>{c.label}</span>
            ))}
          </div>
        </div>
      </div>

      <span style={{ fontSize: 10, color: 'var(--muted)' }}>
        CoinGecko API · Illustrative OHLC trend · Not a forecast
      </span>
    </div>
  );
}
