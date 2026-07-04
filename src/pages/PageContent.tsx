import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';

export default function PageContent({ slug }: { slug: string }) {
  const { pages, settings } = useContent();
  const page = pages.find((item) => item.slug === slug || item.id === slug);

  if (!page) return <main className="state-page"><div><h1>Page not found.</h1><Link to="/">Return home</Link></div></main>;

  return (
    <main className="content-page page-shell">
      <section className="content-page-hero">
        <img src={page.image} alt={page.title} />
        <div>
          <span className="eyebrow">LuckGem Boutique</span>
          <h1>{page.title}</h1>
          <p>{page.hero}</p>
        </div>
      </section>
      <section className="content-page-body">
        <div className="content-page-index"><span className="eyebrow">In detail</span><strong>{String(page.body.length).padStart(2, '0')}</strong><small>Editorial sections</small></div>
        <div className="content-rich-copy">{page.body.map((paragraph, index) => <section key={`${page.id}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><p>{paragraph}</p></section>)}</div>
      </section>
      <section className="content-page-cta">
        <h2>Bring a stone, a story or a question.</h2>
        <div><a className="button button-light" target="_blank" rel="noreferrer" href={whatsappUrl(settings.whatsappNumber, `Hello LuckGem, I would like to discuss ${page.title}.`)}><MessageCircle /> Start a conversation</a><Link className="button button-glass" to="/contact">Contact details <ArrowRight /></Link></div>
      </section>
    </main>
  );
}
