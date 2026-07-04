import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock } from 'lucide-react';
import { useContent } from '../App';

export default function Journal() {
  const { posts } = useContent();
  const featured = posts.find((post) => post.featured) || posts[0];
  const rest = posts.filter((post) => post.id !== featured?.id);

  return (
    <main className="page-shell journal-page">
      <section className="page-hero journal-hero">
        <div>
          <span className="eyebrow">The LuckGem journal</span>
          <h1>Gem knowledge,<br /><em>without the sales fog.</em></h1>
          <p>Detailed field notes for travellers, couples, collectors and first-time gemstone clients—from treatment disclosure to setting proportions.</p>
        </div>
        <div className="page-hero-stat"><strong>{String(posts.length).padStart(2, '0')}</strong><span>Guides and field notes</span></div>
      </section>

      {featured && (
        <section className="journal-feature section">
          <img src={featured.image} alt={featured.title} />
          <div>
            <span className="eyebrow">Featured · {featured.category || 'Journal'}</span>
            <h2>{featured.title}</h2>
            <p>{featured.excerpt}</p>
            <div className="journal-meta"><span><Clock /> {featured.readTime || '6 min'}</span></div>
            <Link className="button button-dark" to={`/journal/${featured.id}`}>Read the full guide <ArrowUpRight /></Link>
          </div>
        </section>
      )}

      <section className="journal-list">
        {rest.map((post, index) => (
          <article key={post.id}>
            <Link to={`/journal/${post.id}`} className="journal-list-image"><img src={post.image} alt={post.title} /></Link>
            <div>
              <span>{post.category || `Article ${String(index + 1).padStart(2, '0')}`} · {post.readTime || '6 min'}</span>
              <h2><Link to={`/journal/${post.id}`}>{post.title}</Link></h2>
              <p>{post.excerpt}</p>
              <Link className="text-link" to={`/journal/${post.id}`}>Read article <ArrowUpRight /></Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
