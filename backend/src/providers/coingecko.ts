export interface CoinGeckoTokenEvidence {
  name: string | null;
  symbol: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
  liquidityUsd: number | null;
  poolAddress: string | null;
  observedAt: string;
  source: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object'
    ? value as Record<string, unknown>
    : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

async function fetchJson(url: string, apiKey?: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (apiKey) headers['x-cg-demo-api-key'] = apiKey;
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`CoinGecko returned HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchCoinGeckoToken(
  mint: string,
  apiKey?: string,
): Promise<CoinGeckoTokenEvidence> {
  const base = 'https://api.coingecko.com/api/v3/onchain/networks/solana/tokens';
  const [tokenPayload, infoPayload] = await Promise.all([
    fetchJson(`${base}/${encodeURIComponent(mint)}?include=top_pools`, apiKey),
    fetchJson(`${base}/${encodeURIComponent(mint)}/info`, apiKey).catch(() => null),
  ]);

  const tokenRoot = asRecord(tokenPayload);
  const tokenData = asRecord(tokenRoot?.data);
  const attributes = asRecord(tokenData?.attributes) ?? {};
  const infoRoot = asRecord(infoPayload);
  const infoData = asRecord(infoRoot?.data);
  const infoAttributes = asRecord(infoData?.attributes) ?? {};
  const included = Array.isArray(tokenRoot?.included) ? tokenRoot.included : [];
  const pool = included
    .map(asRecord)
    .find((item) => item?.type === 'pool') ?? null;
  const poolAttributes = asRecord(pool?.attributes) ?? {};
  const priceChange = asRecord(attributes.price_change_percentage);
  const volume = asRecord(attributes.volume_usd);

  return {
    name: typeof infoAttributes.name === 'string' ? infoAttributes.name : null,
    symbol: typeof infoAttributes.symbol === 'string' ? infoAttributes.symbol : null,
    priceUsd: asNumber(attributes.price_usd),
    marketCapUsd: asNumber(attributes.market_cap_usd),
    fdvUsd: asNumber(attributes.fdv_usd),
    volume24hUsd: asNumber(volume?.h24),
    priceChange24hPct: asNumber(priceChange?.h24),
    liquidityUsd: asNumber(poolAttributes.reserve_in_usd),
    poolAddress: typeof poolAttributes.address === 'string' ? poolAttributes.address : null,
    observedAt: new Date().toISOString(),
    source: 'CoinGecko / GeckoTerminal Onchain API',
  };
}
