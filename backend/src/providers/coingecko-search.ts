import { isValidSolanaAddress } from '../utils/solana-address.js';

export interface SolanaTokenSearchResult {
  mint: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  poolName: string | null;
  liquidityUsd: number | null;
  source: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

export async function searchSolanaTokens(query: string, apiKey?: string): Promise<SolanaTokenSearchResult[]> {
  const url = new URL('https://api.coingecko.com/api/v3/onchain/search/pools');
  url.searchParams.set('query', query);
  url.searchParams.set('network', 'solana');
  url.searchParams.set('include', 'base_token,quote_token');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (apiKey) headers['x-cg-demo-api-key'] = apiKey;
    const response = await fetch(url.toString(), { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`CoinGecko returned HTTP ${response.status}`);
    const payload = asRecord(await response.json());
    const pools = Array.isArray(payload?.data) ? payload.data : [];
    const included = Array.isArray(payload?.included) ? payload.included : [];
    const tokensById = new Map<string, Record<string, unknown>>();

    for (const resource of included) {
      const item = asRecord(resource);
      if (item?.type === 'token' && typeof item.id === 'string') tokensById.set(item.id, item);
    }

    const results = new Map<string, SolanaTokenSearchResult>();
    for (const poolValue of pools) {
      const pool = asRecord(poolValue);
      const poolAttributes = asRecord(pool?.attributes) ?? {};
      const relationships = asRecord(pool?.relationships) ?? {};
      for (const relationName of ['base_token', 'quote_token']) {
        const relation = asRecord(relationships[relationName]);
        const reference = asRecord(relation?.data);
        const tokenId = asText(reference?.id);
        const token = tokenId ? tokensById.get(tokenId) : undefined;
        const attributes = asRecord(token?.attributes) ?? {};
        const mint = asText(attributes.address) ?? (tokenId?.startsWith('solana_') ? tokenId.slice(7) : null);
        if (!mint || !isValidSolanaAddress(mint) || results.has(mint)) continue;
        const imageUrl = asText(attributes.image_url);
        results.set(mint, {
          mint,
          name: asText(attributes.name) ?? 'Unknown token',
          symbol: asText(attributes.symbol) ?? '—',
          imageUrl: imageUrl && /^https:\/\//i.test(imageUrl) ? imageUrl : null,
          poolName: asText(poolAttributes.name),
          liquidityUsd: asNumber(poolAttributes.reserve_in_usd),
          source: 'CoinGecko / GeckoTerminal',
        });
      }
    }

    return [...results.values()].slice(0, 12);
  } finally {
    clearTimeout(timeout);
  }
}
