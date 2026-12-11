import { diagnostic } from './analytics';
export interface TokenSearchResult {
  mint: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  poolName: string | null;
  liquidityUsd: number | null;
  source: string;
}

export type TokenSearchResponse =
  | { ok: true; tokens: TokenSearchResult[] }
  | { ok: false; message: string };

export async function searchSolanaTokens(query: string): Promise<TokenSearchResponse> {
  const started = performance.now();
  let status: number | undefined;
  try {
    const response = await fetch(`/api/v1/token-search?q=${encodeURIComponent(query)}`);
    status = response.status;
    const payload = await response.json() as {
      tokens?: TokenSearchResult[];
      error?: { message?: string };
    };
    if (!response.ok) {
      diagnostic('token_search', started, 'failure', status, 'http_error');
      return { ok: false, message: payload.error?.message ?? 'Token search is unavailable right now.' };
    }
    diagnostic('token_search', started, 'success', status);
    return { ok: true, tokens: Array.isArray(payload.tokens) ? payload.tokens : [] };
  } catch {
    diagnostic('token_search', started, 'failure', status, 'network_or_decode');
    return { ok: false, message: 'Could not reach Emor. Check your connection and try again.' };
  }
}
