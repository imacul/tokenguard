# Emor

**Solana Security Intelligence**  
*Understand before you interact.*

Emor is a read-only investigation tool for Solana tokens and public wallet addresses. It brings together on-chain evidence from Solana RPC and token/market context from the CoinGecko Onchain API so people can inspect observable permissions, account conditions, and available market data before interacting with an asset.

Emor is designed to communicate **confidence, not certainty**. It reports what was checked, where the evidence came from, when it was observed, and what remains unknown. It does not label an asset safe simply because no warning was detected.

## Live product

- **Web app:** https://emor-solana.vercel.app
- **GitHub:** https://github.com/imacul/tokenguard

## Screenshots

Live examples captured on December 13, 2026. The reports show point-in-time evidence and are not safety ratings.

### Token investigation: USDC on Solana

![Emor's live USDC report showing the assessment scope, mint authority, freeze authority and SPL Token program](docs/screenshots/token-report.jpg)

### Public wallet investigation: JUP holdings

![Emor's read-only report showing a public Jupiter wallet scoped to the JUP mint, including the returned account, available market context and permission checks](docs/screenshots/wallet-report.jpg)

This example uses the [publicly documented Jupiter Community Cold Multisig](https://discuss.jup.ag/t/jup-minting-and-accountability/464), filtered to the JUP mint. No wallet connection or transaction signing is required.

## What you can do

### 1. Investigate a token

Search by token name, ticker, or mint address, or paste a mint directly.

Emor can retrieve and display:

- Token identity and available metadata.
- Solana token program ownership (SPL Token or Token-2022).
- Mint and freeze authority status.
- Token supply and decimals.
- Available CoinGecko market context, including price, market capitalization, fully diluted valuation, 24-hour volume, price change, and top indexed pool liquidity.
- Findings with evidence sources, observation timestamps, and data-quality notes.

Market information may be unavailable for tokens that are not indexed or when a provider is unavailable. Emor reports missing data rather than treating it as a clean result.

### 2. Investigate a public wallet

Enter a public Solana wallet address, optionally scoped to a token mint.

Emor reads token accounts returned by Solana RPC and reports:

- Detected token accounts and token balances.
- Distinct token mints and available token identity/market context.
- Frozen account state.
- Delegate and delegated-amount information.
- Separate close authorities.
- Mint and freeze authority status for detected token mints.
- Recognized issuer context for canonical native USDC on Solana.

The wallet report is a point-in-time token-account review, not a complete wallet audit. Native SOL balance, full transaction history, all Token-2022 extensions, reserve backing, and future recipient risk are outside the current scope.

### 3. Export reports

- Export token investigation data as JSON.
- Print token and wallet reports to PDF using the browser's **Save as PDF** option.

## How the integrations work

### CoinGecko API

Emor uses the **CoinGecko Onchain API (GeckoTerminal)** for Solana token discovery and market context.

- Token search queries indexed Solana pools and resolves their base/quote token resources.
- Token investigations request on-chain token details and token information.
- Wallet investigations use CoinGecko where available to add names, symbols, prices, market capitalization, and pool-liquidity context to detected token mints.
- The application labels the data source and observation time. Missing or inconsistent values are not silently presented as verified facts.

CoinGecko data is third-party market context; it is not an endorsement, safety certification, or guarantee of liquidity or execution price.

### Solana

Emor uses Solana Mainnet JSON-RPC to inspect public on-chain account data.

Token investigations use `getAccountInfo` and `getTokenSupply` to inspect mint accounts, supported token program ownership, decimals, supply, mint authority, and freeze authority.

Wallet investigations use `getTokenAccountsByOwner` for both the SPL Token Program and Token-2022 Program, then inspect detected token mints. All investigations are read-only.

## Design principles and limitations

- **Read-only:** Emor does not connect to wallets, request signatures, submit transactions, or move funds.
- **Public data only:** Only public Solana addresses are needed. Never enter a seed phrase or private key.
- **Evidence-led:** Findings include the relevant source and observation time where available.
- **No false guarantees:** “No warning detected” does not mean “safe.”
- **Partial results are explicit:** Provider outages, unindexed tokens, and missing evidence may produce partial reports.
- **No identity claims:** Emor does not attempt to identify the person behind a public address.
- **Limited coverage:** This is not a full smart-contract audit, transaction-history investigation, issuer-reserve attestation, or investment recommendation.

## Technology

- React 19
- TypeScript
- Vite
- Vercel Functions
- Solana Mainnet JSON-RPC
- CoinGecko Onchain API / GeckoTerminal

## Run locally

### Requirements

- Node.js 20 or later
- npm
- A CoinGecko Demo API key (recommended for API access)
- A Solana Mainnet RPC endpoint (the public endpoint is used as a fallback)

### 1. Clone the repository

```bash
git clone https://github.com/imacul/tokenguard.git
cd tokenguard
npm install
```

### 2. Configure environment variables

Create your local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, you can use:

```powershell
Copy-Item .env.example .env
```

Set the following values in `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `SOLANA_RPC_URL` | No | Solana Mainnet JSON-RPC endpoint. Defaults to the public Solana endpoint if omitted. A dedicated RPC provider is recommended for reliable usage. |
| `COINGECKO_API_KEY` | Recommended | CoinGecko Demo API key, sent server-side using the `x-cg-demo-api-key` header. |

Do not commit `.env` or expose API keys in client-side code. The repository's `.gitignore` excludes local environment files.

### 3. Start the application

For frontend-only development:

```bash
npm run dev
```

For local development with Vercel API functions:

```bash
npm run dev:vercel -- --listen 3000
```

Open http://localhost:3000 when using the Vercel development command.

### 4. Build and type-check

```bash
npm run build
```

## API routes

The application exposes the following Vercel Function routes:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | API health check |
| `GET` | `/api/v1/token-search?q=USDC` | Search indexed Solana tokens |
| `POST` | `/api/v1/investigations` | Investigate a token mint |
| `POST` | `/api/v1/wallet-investigations` | Investigate a public wallet, optionally filtered by mint |

Example token investigation request:

```bash
curl -X POST http://localhost:3000/api/v1/investigations \
  -H "Content-Type: application/json" \
  -d '{"mint":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGZwyTDt1v"}'
```

Example wallet investigation request:

```bash
curl -X POST http://localhost:3000/api/v1/wallet-investigations \
  -H "Content-Type: application/json" \
  -d '{"wallet":"YOUR_PUBLIC_SOLANA_WALLET_ADDRESS"}'
```

Use a real public address when testing. Never provide a private key or seed phrase.

## Deployment

The project is configured for Vercel and can be connected to this GitHub repository for automatic deployments from the production branch.

1. Import the repository into Vercel.
2. Configure `SOLANA_RPC_URL` and `COINGECKO_API_KEY` as server-side environment variables for the required deployment environments.
3. Deploy the project.
4. Verify the health, token search, token investigation, and wallet investigation routes in the deployed environment.

Do not expose secrets in screenshots, logs, issue reports, or public commits.

## Data attribution

Market and token information provided by CoinGecko is sourced through the CoinGecko Onchain API / GeckoTerminal. Solana account and token-program evidence is sourced from Solana Mainnet JSON-RPC.

- CoinGecko: https://www.coingecko.com/
- CoinGecko API documentation: https://docs.coingecko.com/
- Solana documentation: https://solana.com/docs

## Hackathon build

Emor is being developed for the **Long Tail: A Solana Hackathon**. The hackathon-period implementation includes the CoinGecko-powered Solana token discovery and market-data integration, on-chain token investigations, public-wallet token-account investigations, evidence and coverage reporting, and report exports.

Changes built during the hackathon:

- **December 7:** Added the [read-only public-wallet investigation](https://github.com/imacul/tokenguard/commit/449ef4e) for token-account balances, conditions and permissions.
- **December 8:** Added [Solana token discovery in the UI](https://github.com/imacul/tokenguard/commit/d3299c0) with [CoinGecko-backed token search](https://github.com/imacul/tokenguard/commit/fe1889e).
- **December 8:** Added browser PDF export for [token](https://github.com/imacul/tokenguard/commit/81a85f8) and [wallet](https://github.com/imacul/tokenguard/commit/7aebb11) reports.

## Disclaimer

Emor provides informational, point-in-time observations from public blockchain data and third-party market-data providers. Data can be delayed, incomplete, unavailable, or incorrect. A finding is not proof of malicious activity, and the absence of a finding is not proof of safety. Emor does not provide financial, legal, or investment advice. Always verify token mint addresses and conduct your own research before interacting with any asset.

---

Built with a focus on transparent evidence and safer Solana interactions.
