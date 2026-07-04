import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';

export default function JournalDetail() {
  const { id } = useParams();
  const { posts, settings } = useContent();
  const post = posts.find((item) => item.id === id || item.slug === id);

  if (!post) return <main className="state-page"><div><h1>Article not found.</h1><Link to="/journal">Back to the journal</Link></div></main>;

  return (
    <main className="article-page">
      <section className="article-hero">
        <img src={post.image} alt={post.title} />
        <div className="article-hero-shade" />
        <Link className="back-link light" to="/journal"><ArrowLeft /> All field notes</Link>
        <div className="article-hero-copy">
          <span className="eyebrow">{post.category || 'Journal'}</span>
          <h1>{post.title}</h1>
          <p>{post.excerpt}</p>
          <span className="article-time"><Clock /> {post.readTime || '6 min read'}</span>
        </div>
      </section>

      <article className="article-body">
        <aside>
          <span className="eyebrow">Private guidance</span>
          <p>Need help applying this to an actual gemstone or jewellery brief?</p>
          <a className="button button-dark" target="_blank" rel="noreferrer" href={whatsappUrl(settings.whatsappNumber, `Hello LuckGem, I read “${post.title}” and would like guidance.`)}><MessageCircle /> Ask on WhatsApp</a>
        </aside>
        <div className="article-copy">
          {(post.body || [post.excerpt]).map((paragraph, index) => <p key={`${post.id}-${index}`}>{paragraph}</p>)}
        </div>
      </article>
    </main>
  );
}
