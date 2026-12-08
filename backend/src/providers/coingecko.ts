export interface CoinGeckoTokenEvidence {
  name: string | null;
  symbol: string | null;
  imageUrl: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
  liquidityUsd: number | null;
  poolAddress: string | null;
  dataWarnings: string[];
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
  const relationships = asRecord(tokenData?.relationships);
  const topPoolsRelationship = asRecord(relationships?.top_pools);
  const topPoolRefs = Array.isArray(topPoolsRelationship?.data) ? topPoolsRelationship.data : [];
  const topPoolId = asRecord(topPoolRefs[0])?.id;
  const included = Array.isArray(tokenRoot?.included) ? tokenRoot.included : [];
  const pool = typeof topPoolId === 'string'
    ? included.map(asRecord).find((item) => item?.type === 'pool' && item.id === topPoolId) ?? null
    : null;
  const poolAttributes = asRecord(pool?.attributes) ?? {};
  const priceChange = asRecord(attributes.price_change_percentage);
  const volume = asRecord(attributes.volume_usd);
  const priceUsd = asNumber(attributes.price_usd);
  const rawMarketCap = asNumber(attributes.market_cap_usd);
  const fdvUsd = asNumber(attributes.fdv_usd);
  const dataWarnings: string[] = [];

  // Market cap should not exceed FDV for the same asset and observation.
  // Preserve the source value only when it passes this basic consistency check.
  const marketCapUsd = rawMarketCap !== null && fdvUsd !== null && rawMarketCap > fdvUsd * 1.02
    ? (dataWarnings.push('CoinGecko market cap exceeded FDV; market cap withheld pending validation.'), null)
    : rawMarketCap;

  if (topPoolRefs.length > 0 && !pool) {
    dataWarnings.push('The top-pool relationship was returned, but its pool details were not included.');
  }

  return {
    name: typeof attributes.name === 'string'
      ? attributes.name
      : typeof infoAttributes.name === 'string' ? infoAttributes.name : null,
    symbol: typeof attributes.symbol === 'string'
      ? attributes.symbol
      : typeof infoAttributes.symbol === 'string' ? infoAttributes.symbol : null,
    imageUrl: typeof infoAttributes.image_url === 'string' && /^https:\/\//i.test(infoAttributes.image_url)
      ? infoAttributes.image_url
      : null,
    priceUsd,
    marketCapUsd,
    fdvUsd,
    volume24hUsd: asNumber(volume?.h24),
    priceChange24hPct: asNumber(priceChange?.h24),
    liquidityUsd: pool ? asNumber(poolAttributes.reserve_in_usd) : null,
    poolAddress: pool && typeof poolAttributes.address === 'string' ? poolAttributes.address : null,
    dataWarnings,
    observedAt: new Date().toISOString(),
    source: 'CoinGecko / GeckoTerminal Onchain API',
  };
}
