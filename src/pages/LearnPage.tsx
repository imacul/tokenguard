import { ArrowRight } from 'lucide-react';
import { LEARN_ARTICLES } from '../data/learnArticles';
import { AURORA_MINT } from '../data/mockTokens';

interface LearnPageProps {
  selectedSlug: string | null;
  onSelectArticle: (slug: string | null) => void;
  onInvestigateSample: (mint: string) => void;
}

export function LearnPage({
  selectedSlug,
  onSelectArticle,
  onInvestigateSample,
}: LearnPageProps) {
  const activeArticle = selectedSlug
    ? LEARN_ARTICLES.find((a) => a.slug === selectedSlug) ?? LEARN_ARTICLES[0]
    : null;

  if (activeArticle) {
    return (
      <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            className="btn-ghost-link"
            style={{ color: 'var(--muted)', fontSize: 12 }}
            onClick={() => onSelectArticle(null)}
          >
            ← Back to Learn Centre
          </button>
          <span className="overline">
            {activeArticle.topic} · {activeArticle.readTime.toUpperCase()}
          </span>
          <h1 className="page-title">{activeArticle.title}</h1>
          <p className="muted-copy" style={{ maxWidth: 740 }}>
            {activeArticle.summary}
          </p>
        </div>

        <div className="grid-article">
          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {activeArticle.sections.map((sec) => (
              <div key={sec.id} id={sec.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h2 className="section-title">{sec.heading}</h2>
                <p className="muted-copy">{sec.body}</p>
                {sec.codeExample && (
                  <pre
                    className="mono"
                    style={{
                      margin: 0,
                      padding: 16,
                      borderRadius: 8,
                      background: 'var(--bg)',
                      color: 'var(--text)',
                      fontSize: 12,
                      overflowX: 'auto',
                    }}
                  >
                    {sec.codeExample}
                  </pre>
                )}
              </div>
            ))}
          </article>

          <aside className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className="section-title">On this page</h3>
            {activeArticle.sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                style={{ fontSize: 13, color: 'var(--primary)' }}
              >
                {sec.heading}
              </a>
            ))}
            <hr className="divider" />
            <p className="muted-copy" style={{ fontSize: 12 }}>
              See how these checks look inside a full Solana token report.
            </p>
            <button
              type="button"
              className="btn-primary btn-primary-md"
              onClick={() => onInvestigateSample(AURORA_MINT)}
            >
              <span>Inspect AURORA sample</span>
              <ArrowRight size={15} />
            </button>
          </aside>
        </div>
      </>
    );
  }

  const featured = LEARN_ARTICLES[0];

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="overline">WORKSPACE / LEARN CENTRE</span>
        <h1 className="page-title">Learn Centre</h1>
        <p className="muted-copy">
          Clear, plain-English guides to Solana token permissions, liquidity depth, and reading
          evidence without guarantees.
        </p>
      </div>

      {/* Featured Guide */}
      <section className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 24,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 560px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="overline">FEATURED GUIDE / {featured.topic}</span>
            <h2 className="page-title">What is mint authority?</h2>
            <p className="muted-copy">
              Learn who can increase a token’s supply, how to read the mint account, and why a
              disabled authority is not a safety guarantee.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary btn-primary-md"
              onClick={() => onSelectArticle(featured.slug)}
            >
              <span>Read guide</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onInvestigateSample(AURORA_MINT)}
            >
              Investigate Token
            </button>
          </div>
        </div>
      </section>

      {/* Article library */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 className="section-title">Browse security guides</h2>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>
            {LEARN_ARTICLES.length} topics · Beginner friendly
          </span>
        </div>

        <div className="grid-3">
          {LEARN_ARTICLES.map((article) => (
            <div
              key={article.slug}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    color: 'var(--muted)',
                  }}
                >
                  <span className="mono" style={{ color: 'var(--primary)' }}>
                    {article.topic}
                  </span>
                  <span>{article.readTime}</span>
                </div>
                <h3 className="section-title">{article.title}</h3>
                <p className="muted-copy">{article.summary}</p>
              </div>

              <button
                type="button"
                className="btn-ghost-link"
                style={{ fontSize: 12 }}
                onClick={() => onSelectArticle(article.slug)}
              >
                Read guide →
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
