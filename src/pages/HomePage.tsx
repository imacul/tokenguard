import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Search, Shield } from 'lucide-react';
import posthog from 'posthog-js';
import type { HistoryEntry, TimestampMode } from '../types/tokenguard';
import { formatTimestamp } from '../utils/formatters';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TokenAvatar } from '../components/ui/TokenAvatar';
import { searchSolanaTokens, type TokenSearchResult } from '../services/tokenSearchClient';

interface HomePageProps {
  history: HistoryEntry[];
  timestampMode: TimestampMode;
  onInvestigate: (mint: string) => void;
  onInvestigateWallet: (wallet: string, mint?: string) => void;
  onOpenHistory: () => void;
  onOpenLearn: (slug?: string) => void;
}
export function HomePage({ history, timestampMode, onInvestigate, onInvestigateWallet, onOpenHistory, onOpenLearn }: HomePageProps) {
  const [address, setAddress] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [walletMint, setWalletMint] = useState('');
  const [tokenQuery, setTokenQuery] = useState('');
  const [tokenResults, setTokenResults] = useState<TokenSearchResult[]>([]);
  const [tokenSearchLoading, setTokenSearchLoading] = useState(false);
  const [tokenSearchMessage, setTokenSearchMessage] = useState('');
  useEffect(() => {
    const query = tokenQuery.trim();
    if (query.length < 2) {
      setTokenResults([]);
      setTokenSearchLoading(false);
      setTokenSearchMessage('');
      return;
    }
    let cancelled = false;
    setTokenSearchLoading(true);
    setTokenSearchMessage('');
    const timer = window.setTimeout(() => {
      void searchSolanaTokens(query).then((result) => {
        if (cancelled) return;
        posthog.capture('token_search_performed', {
          result_count: result.ok ? result.tokens.length : 0,
          succeeded: result.ok,
        });
        if (result.ok) {
          setTokenResults(result.tokens);
          setTokenSearchMessage(result.tokens.length ? '' : 'No matching Solana tokens were returned. Try another name, symbol or mint address.');
        } else {
          setTokenResults([]);
          setTokenSearchMessage(result.message);
        }
      }).finally(() => {
        if (!cancelled) setTokenSearchLoading(false);
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tokenQuery]);
  const submit = (event: FormEvent) => { event.preventDefault(); onInvestigate(address); };
  const recent = history.filter((item) => !item.isIllustrative).slice(0, 3);
  return <>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="hero-intro-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <span className="overline overline-lg">SOLANA SECURITY INTELLIGENCE</span>
          <h1 className="display-title">Understand before<br />you interact.</h1>
          <p className="muted-copy" style={{ fontSize: 16, maxWidth: 600 }}>Investigate a Solana token using observable on-chain and market evidence. See what was verified, where it came from, and what remains unknown.</p>
          <div className="hero-benefits"><span style={{ color: 'var(--success)' }}>✓ No wallet connection</span><span style={{ color: 'var(--muted)' }}>✓ Read-only investigation</span></div>
        </div>
        <div className="card desktop-only" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Shield size={20} color="#8B7CFF" />
          <strong>Evidence, not a verdict</strong>
          <p className="muted-copy" style={{ fontSize: 13 }}>Emor checks mint permissions, token program details and market context. It shows the evidence behind each observation without claiming a token is safe.</p>
        </div>
      </div>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16 }}>Find a Solana token</h2>
          <p className="muted-copy" style={{ margin: '6px 0 0', fontSize: 12 }}>Search by token name, ticker or mint address. Select the exact token you want to investigate.</p>
        </div>
        <div className="input-box"><Search size={18} color="#8491A8" /><input value={tokenQuery} onChange={(event) => setTokenQuery(event.target.value)} placeholder="Search USDC, Raydium, BONK or paste a mint..." aria-label="Search Solana tokens" /></div>
        {tokenSearchLoading && <p className="muted-copy" style={{ fontSize: 12 }}>Searching CoinGecko's Solana token index…</p>}
        {tokenSearchMessage && <p role="status" className="muted-copy" style={{ fontSize: 12 }}>{tokenSearchMessage}</p>}
        {tokenResults.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
          {tokenResults.map((token) => <button key={token.mint} type="button" onClick={() => { posthog.capture('token_search_result_selected', { symbol: token.symbol }); onInvestigate(token.mint); }} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 14px', width: '100%', textAlign: 'left', color: 'var(--text)', background: 'var(--surface-inset)', border: 0, borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
            <TokenAvatar symbol={token.symbol} imageUrl={token.imageUrl} size={38} />
            <span style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ fontWeight: 600 }}>{token.name} <span style={{ color: 'var(--muted)', fontWeight: 400 }}>({token.symbol})</span></span>
              <span className="mono" style={{ color: 'var(--muted)', fontSize: 10, overflowWrap: 'anywhere' }}>{token.mint}</span>
              <span style={{ color: 'var(--muted)', fontSize: 10 }}>Solana · CoinGecko indexed</span>
            </span>
            <ArrowRight size={16} color="var(--primary)" />
          </button>)}
        </div>}
        <p className="muted-copy" style={{ margin: 0, fontSize: 11 }}>Search results cover tokens CoinGecko has indexed with Solana pool data; they are not a complete registry of every minted token, and are not verified or endorsed. Names and tickers can be copied, so check the mint address carefully.</p>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <label htmlFor="manual-token-mint" style={{ fontSize: 12, color: 'var(--muted)' }}>Or investigate using a mint address directly</label>
          <div className="search-action-row" style={{ display: 'flex', gap: 12 }}>
            <div className="input-box"><Search size={18} color="#8491A8" /><input id="manual-token-mint" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Paste a Solana token mint address" aria-label="Solana token mint address" /></div>
            <button type="submit" className="btn-primary"><span>Investigate token</span><ArrowRight size={16} /></button>
          </div>
        </form>
      </section>
      <form onSubmit={(event) => { event.preventDefault(); onInvestigateWallet(walletAddress, walletMint); }} className="card wallet-investigation-form" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div><h2 style={{ margin: 0, fontSize: 16 }}>Investigate a wallet</h2><p className="muted-copy" style={{ margin: '6px 0 0', fontSize: 12 }}>Review token accounts, balances, frozen states, delegates and close authorities using a public address. No wallet connection or signing.</p></div>
        <div className="input-box wallet-input-box"><Search size={18} color="#8491A8" /><input value={walletAddress} onChange={(event) => setWalletAddress(event.target.value)} placeholder="Paste a Solana public wallet address" aria-label="Solana public wallet address" /></div>
        <div className="input-box wallet-input-box"><Search size={18} color="#8491A8" /><input value={walletMint} onChange={(event) => setWalletMint(event.target.value)} placeholder="Optional: filter to a token mint (e.g. USDC)" aria-label="Optional token mint filter" /></div>
        <button type="submit" className="btn-primary" style={{ alignSelf: 'flex-start' }}>Investigate wallet <ArrowRight size={16} /></button>
        <p className="muted-copy" style={{ margin: 0, fontSize: 12 }}>Only enter a public address. Never enter a seed phrase or private key. Wallet activity history and issuer-level checks are not included in this first version.</p>
      </form>
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}><h2 className="section-title-lg">Recent live investigations</h2><button className="btn-ghost-link" onClick={onOpenHistory}>View history →</button></div>
      {recent.length === 0 ? <div className="card"><p className="muted-copy">No live investigations saved in this browser yet. Your first real report will appear here.</p></div> : <div className="data-table-card">
        <div className="data-table-head"><span>TOKEN</span><span>STATUS</span><span>KEY SIGNAL</span><span>CHECKED ({timestampMode})</span><span /></div>
        {recent.map((item) => <button key={item.id} type="button" className="data-table-row" onClick={() => onInvestigate(item.mint)} style={{ width: '100%', textAlign: 'left', color: 'inherit', background: 'transparent', border: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><TokenAvatar symbol={item.symbol} imageUrl={item.imageUrl} size={36} /><div><div>{item.name}</div><div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{item.symbol} · Solana</div></div></div>
          <StatusBadge status={item.classification} /><span className="muted-copy" style={{ fontSize: 12 }}>{item.keySignal}</span><span className="muted-copy" style={{ fontSize: 12 }}>{formatTimestamp(item.checkedUtc, timestampMode, true)}</span><ArrowRight size={16} />
        </button>)}
      </div>}
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}><h2 className="section-title-lg">Understand the evidence</h2><button className="btn-ghost-link" onClick={() => onOpenLearn()}>Explore learning centre ↗</button></div>
      <div className="grid-3">
        {[{title:'Mint and freeze authorities',body:'Understand who can increase supply or freeze token accounts.',slug:'mint-authority',icon:Shield},{title:'Liquidity context',body:'Learn what indexed pool liquidity can and cannot tell you.',slug:'liquidity',icon:ArrowRight},{title:'Unknown is not safe',body:'Interpret missing, stale and incomplete evidence correctly.',slug:'common-solana-risks',icon:BookOpen}].map((item) => { const Icon=item.icon; return <div className="card" key={item.slug} style={{display:'flex',flexDirection:'column',gap:12}}><Icon size={18} color="#8B7CFF"/><strong>{item.title}</strong><p className="muted-copy" style={{fontSize:13}}>{item.body}</p><button className="btn-ghost-link" onClick={()=>onOpenLearn(item.slug)}>Read guide →</button></div>; })}
      </div>
    </section>
  </>;
}
