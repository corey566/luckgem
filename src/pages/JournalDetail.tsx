import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

export default function JournalDetail() {
  const { id } = useParams();
  const { posts } = useContent();
  const post = posts.find((item) => item.id === id || item.slug === id);
  if (!post) return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">JOURNAL</span><h1>Article not found.</h1></div><Link className="ref-pill-button dark" to="/journal"><ArrowLeft /> Back to journal</Link></section></main>;
  return <main className="ref-editorial">
    <div className="ref-shell"><Link className="ref-text-link" to="/journal"><ArrowLeft size={13} /> Journal</Link></div>
    <section className="ref-shell ref-editorial-hero" data-ref-reveal><SmartImage src={post.image} alt={post.title} fallbackLabel="Journal image unavailable" /><div><span className="ref-kicker">{post.category || 'JOURNAL'} / {post.readTime || '6 MIN'}</span><h1>{post.title}</h1><p>{post.excerpt}</p></div></section>
    <section className="ref-shell ref-editorial-body" data-ref-reveal><aside><span className="ref-kicker">FIELD NOTE</span><h2>{post.title}</h2><Link className="ref-text-link" to="/learn">Continue learning <ArrowRight /></Link></aside><article className="ref-editorial-copy">{(post.body || [post.excerpt]).map((paragraph, index) => <p key={`${post.id}-${index}`}>{paragraph}</p>)}</article></section>
  </main>;
}
