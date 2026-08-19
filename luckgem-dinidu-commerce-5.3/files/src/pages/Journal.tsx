import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

export default function Journal() {
  const { posts } = useContent();
  const categories = useMemo(() => ['All', ...Array.from(new Set(posts.map((post) => post.category || 'Journal')))], [posts]);
  const [category, setCategory] = useState('All');
  const visible = category === 'All' ? posts : posts.filter((post) => (post.category || 'Journal') === category);
  const featured = visible.find((post) => post.featured) || visible[0];
  const rest = visible.filter((post) => post.id !== featured?.id);

  return <main className="ref-page lg-journal-page">
    <section className="ref-shell lg-journal-hero" data-ref-reveal>
      <div><span className="ref-kicker">THE LUCKGEM JOURNAL</span><h1>Stories of craft, gemstones and choosing well.</h1></div>
      <p>Practical buying guides, sapphire knowledge, jewellery design decisions and Sri Lankan context—written to help before the studio conversation begins.</p>
    </section>

    <div className="ref-shell lg-journal-filters" aria-label="Journal categories">{categories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>

    {featured && <section className="ref-shell lg-journal-feature" data-ref-reveal>
      <Link to={`/journal/${featured.slug || featured.id}`} className="lg-journal-feature-media"><SmartImage src={featured.image} alt={featured.title} fallbackLabel="Journal image unavailable" /></Link>
      <div className="lg-journal-feature-copy"><small>{featured.category || 'Journal'} · {featured.readTime || '6 min'}</small><h2>{featured.title}</h2><p>{featured.excerpt}</p><Link className="ref-pill-button dark" to={`/journal/${featured.slug || featured.id}`}>Read article <ArrowRight /></Link></div>
    </section>}

    <section className="ref-shell lg-journal-grid" data-ref-reveal>{rest.map((post) => <Link to={`/journal/${post.slug || post.id}`} key={post.id} className="lg-journal-card"><SmartImage src={post.image} alt={post.title} fallbackLabel="Journal image unavailable" /><div><small>{post.category || 'Journal'} · {post.readTime || '6 min'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><span>Read article <ArrowUpRight /></span></div></Link>)}</section>
  </main>;
}
