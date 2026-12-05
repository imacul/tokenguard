declare const process: {
  env: Record<string, string | undefined>;
};

export interface ServerEnvironment {
  databaseUrl?: string;
  solanaRpcUrl: string;
  coingeckoApiKey?: string;
}

function readOptionalValue(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function readServerEnvironment(): ServerEnvironment {
  return {
    databaseUrl: readOptionalValue('DATABASE_URL'),
    solanaRpcUrl:
      readOptionalValue('SOLANA_RPC_URL') ?? 'https://api.mainnet-beta.solana.com',
    coingeckoApiKey: readOptionalValue('COINGECKO_API_KEY'),
  };
}
