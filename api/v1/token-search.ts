import { readServerEnvironment } from '../../backend/src/config/env.js';
import { searchSolanaTokens } from '../../backend/src/providers/coingecko-search.js';

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: unknown): void;
}

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  if (request.method !== 'GET') {
    response.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET for this endpoint.' } });
    return;
  }

  const rawQuery = request.query?.q;
  const query = (Array.isArray(rawQuery) ? rawQuery[0] : rawQuery)?.trim() ?? '';
  if (query.length < 2 || query.length > 64) {
    response.status(400).json({ error: { code: 'INVALID_QUERY', message: 'Search must be between 2 and 64 characters.' } });
    return;
  }

  try {
    const environment = readServerEnvironment();
    const tokens = await searchSolanaTokens(query, environment.coingeckoApiKey);
    response.status(200).json({ network: 'solana', query, tokens, source: 'CoinGecko / GeckoTerminal Onchain API' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Token search is temporarily unavailable.';
    response.status(502).json({ error: { code: 'TOKEN_SEARCH_UNAVAILABLE', message } });
  }
}
