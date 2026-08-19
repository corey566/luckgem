import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

export default function PageContent({ slug }: { slug: string }) {
  const { pages } = useContent();
  const page = pages.find((item) => item.slug === slug || item.id === slug);
  if (!page) return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">LUCKGEM</span><h1>Page not found.</h1></div><Link className="ref-pill-button dark" to="/">Return home</Link></section></main>;
  return <main className="ref-editorial">
    <section className="ref-shell ref-editorial-hero" data-ref-reveal><SmartImage src={page.image} alt={page.title} fallbackLabel="Studio image unavailable" /><div><span className="ref-kicker">LUCKGEM / STUDIO</span><h1>{page.title}</h1><p>{page.hero}</p></div></section>
    <section className="ref-shell ref-editorial-body" data-ref-reveal><aside><span className="ref-kicker">IN DETAIL</span><h2>{page.title}</h2><Link className="ref-text-link" to="/contact">Ask the studio <ArrowRight /></Link></aside><div className="ref-editorial-copy">{page.body.map((paragraph, index) => <p key={`${page.id}-${index}`}>{paragraph}</p>)}</div></section>
  </main>;
}
