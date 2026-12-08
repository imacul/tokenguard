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
  try {
    const response = await fetch(`/api/v1/token-search?q=${encodeURIComponent(query)}`);
    const payload = await response.json() as {
      tokens?: TokenSearchResult[];
      error?: { message?: string };
    };
    if (!response.ok) {
      return { ok: false, message: payload.error?.message ?? 'Token search is unavailable right now.' };
    }
    return { ok: true, tokens: Array.isArray(payload.tokens) ? payload.tokens : [] };
  } catch {
    return { ok: false, message: 'Could not reach TokenGuard. Check your connection and try again.' };
  }
}
