import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

export default function Journal() {
  const { posts } = useContent();
  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">JOURNAL / FIELD NOTES</span><h1>Read before you decide.</h1></div><p>Gemstone comparison, treatments, settings, certification, care and Sri Lankan context—written to support real buying and design decisions.</p></section>
    <section className="ref-shell ref-insight-grid ref-journal-grid" data-ref-reveal>{posts.map((post, index) => <Link className={`ref-insight-card ${index % 4 === 1 ? 'dark' : ''}`} to={`/journal/${post.slug || post.id}`} key={post.id}><SmartImage src={post.image} alt={post.title} fallbackLabel="Journal image unavailable" /><div><small>{post.category || 'Journal'} · {post.readTime || '6 min'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><ArrowRight /></div></Link>)}</section>
  </main>;
}
