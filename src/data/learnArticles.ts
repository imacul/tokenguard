import type { LearnArticle } from '../types/tokenguard';

export const LEARN_ARTICLES: LearnArticle[] = [
  {
    slug: 'mint-authority',
    topic: 'TOKEN PERMISSIONS',
    readTime: '3 min read',
    title: 'Mint authority',
    summary: 'Who can issue new tokens, and why additional supply can dilute holders.',
    featured: true,
    sections: [
      {
        id: 'what-it-does',
        heading: '01 / What the permission does',
        body: 'A mint account records the token’s authority. If a mint authority is present, the authorized signer can increase supply. That may be expected for some projects, but unexpected issuance can dilute existing holders.',
      },
      {
        id: 'how-to-read',
        heading: '02 / How to read the evidence',
        body: 'Check the mint account with Solana RPC. A null mint-authority field means no authority is set. An address in that field means the permission exists; it does not prove that more tokens will be issued.',
        codeExample: `// Solana RPC getAccountInfo (parsed mint account)
{
  "mintAuthority": null,
  "supply": "999999850000000",
  "decimals": 6,
  "isInitialized": true,
  "freezeAuthority": null
}`,
      },
      {
        id: 'what-next',
        heading: '03 / What to check next',
        body: 'Confirm the exact mint address. Review freeze authority, Token-2022 extensions, and the distribution of supply. Treat missing evidence as unknown, not as a pass.',
      },
    ],
  },
  {
    slug: 'freeze-authority',
    topic: 'TOKEN PERMISSIONS',
    readTime: '3 min read',
    title: 'Freeze authority',
    summary: 'Who can restrict movement in a token account and what freezing does.',
    sections: [
      {
        id: 'what-it-does',
        heading: '01 / What freeze authority controls',
        body: 'When a freeze authority is set on an SPL token mint, the holder of that key can freeze individual token accounts. Frozen accounts cannot transfer or sell their balance until thawed.',
      },
      {
        id: 'how-to-read',
        heading: '02 / Reading the RPC field',
        body: 'Inspect the freezeAuthority field on the mint account. When null, no address can freeze holder accounts. When an address is present, check whether it belongs to a known compliance program or an unverified EOA.',
        codeExample: `"freezeAuthority": null  // No account can be frozen`,
      },
      {
        id: 'what-next',
        heading: '03 / Context matters',
        body: 'Some regulated stablecoins retain freeze authority intentionally. For community or utility tokens, active freeze authority is typically flagged as a warning or high-risk signal.',
      },
    ],
  },
  {
    slug: 'liquidity',
    topic: 'MARKET STRUCTURE',
    readTime: '4 min read',
    title: 'Liquidity',
    summary: 'How pool depth and price impact affect your ability to enter or exit.',
    sections: [
      {
        id: 'why-depth-matters',
        heading: '01 / Why pool depth matters',
        body: 'Liquidity measures how much capital sits in active trading pools relative to a token’s market cap. Thin pools amplify slippage: even modest sell orders can move the price dramatically.',
      },
      {
        id: 'how-to-read',
        heading: '02 / Measuring liquidity to market cap',
        body: 'TokenGuard compares indexed pool liquidity against market capitalization and checks whether LP tokens are locked or burned. When lock coverage is incomplete, lock status is reported as Unknown rather than passed.',
        codeExample: `Observed: $386.2K ÷ $4.82M = 8.0%\nReview threshold: < 10.0% flags thin liquidity`,
      },
      {
        id: 'what-next',
        heading: '03 / What to verify before trading',
        body: 'Check quoted price impact for your intended order size and verify whether liquidity is concentrated in a single unverified pool.',
      },
    ],
  },
  {
    slug: 'holder-concentration',
    topic: 'OWNERSHIP',
    readTime: '4 min read',
    title: 'Holder concentration',
    summary: 'Why ownership concentrated in a few wallets can increase market risk.',
    sections: [
      {
        id: 'concentration-risk',
        heading: '01 / Supply concentration basics',
        body: 'If a small group of wallets controls a large share of circulating supply, coordinated selling can overwhelm available pool liquidity and cause abrupt drawdowns.',
      },
      {
        id: 'how-to-read',
        heading: '02 / Excluding pools and burn accounts',
        body: 'Raw top-holder lists can be misleading if DEX pools or burn addresses are counted as whales. TokenGuard excludes known pools and burn accounts before calculating top-10 share.',
        codeExample: `Method: Top 10 wallets / circulating supply\nExcludes: Known pools + burn accounts`,
      },
      {
        id: 'what-next',
        heading: '03 / Interpreting thresholds',
        body: 'A top-10 share above 30% triggers a concentration warning. Also inspect whether the largest single wallet exceeds pool liquidity.',
      },
    ],
  },
  {
    slug: 'token-extensions',
    topic: 'SPL PROGRAM',
    readTime: '5 min read',
    title: 'Token extensions',
    summary: 'What Token-2022 features, such as transfer fees and hooks, can change.',
    sections: [
      {
        id: 'token-2022',
        heading: '01 / Legacy SPL vs. Token-2022',
        body: 'Solana’s Token-2022 program introduces programmable extensions on the mint itself, including transfer fees, permanent delegates, non-transferable tokens, and custom transfer hooks.',
      },
      {
        id: 'how-to-read',
        heading: '02 / Auditing active extensions',
        body: 'TokenGuard checks which token program owns the mint account. Legacy SPL Token mints cannot execute Token-2022 extensions; Token-2022 mints list their enabled extensions explicitly.',
        codeExample: `"ownerProgram": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" // Legacy SPL`,
      },
      {
        id: 'what-next',
        heading: '03 / Red flags to watch',
        body: 'Pay particular attention to PermanentDelegate and high TransferFeeConfig values, which allow delegated transfers or unexpected fees on every swap.',
      },
    ],
  },
  {
    slug: 'common-solana-risks',
    topic: 'FUNDAMENTALS',
    readTime: '4 min read',
    title: 'Common Solana risks',
    summary: 'Missing or unverified data is not a pass. Learn how to weigh incomplete evidence before you act.',
    sections: [
      {
        id: 'uncertainty',
        heading: '01 / What “No Issue Detected” means',
        body: 'No Issue Detected means no issue was found in the specific checks run at that snapshot timestamp. It is never a guarantee of safety, and market conditions or permissions can change.',
      },
      {
        id: 'unknown-rule',
        heading: '02 / Never treat Unknown as a pass',
        body: 'When an external provider is unavailable or LP lock registries lack coverage, TokenGuard marks the check Unknown rather than guessing or hiding uncertainty.',
      },
      {
        id: 'checklist',
        heading: '03 / Practical pre-interaction checklist',
        body: 'Always verify the exact mint address, confirm authorities, inspect top holders against pool liquidity, and never connect a signing wallet just to inspect token intelligence.',
      },
    ],
  },
];
