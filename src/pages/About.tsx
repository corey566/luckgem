import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../App';

export default function About() {
  const { pages } = useContent();
  const page = pages.find((item) => item.slug === 'about');
  const paragraphs = page?.body || [];
  return (
    <main className="page-shell about-page">
      <section className="about-hero"><div><span className="eyebrow">Our story</span><h1>{page?.hero || 'A local gem story, designed for the world.'}</h1></div><img src={page?.image || 'https://images.pexels.com/photos/6263066/pexels-photo-6263066.jpeg?auto=compress&cs=tinysrgb&w=1800'} alt="LuckGem gemstone and jewellery story" /></section>
      <section className="about-grid">
        <div className="about-statement"><span className="eyebrow">The idea</span><h2>LuckGem connects discovery, sourcing and jewellery design.</h2></div>
        <div className="about-copy">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      </section>
      <section className="values-grid">
        <article><small>01</small><h3>Clarity before pressure</h3><p>Explain treatment, dimensions, origin wording and documentation in plain language before a customer makes a decision.</p></article>
        <article><small>02</small><h3>Stone-led design</h3><p>Build the setting around the exact gemstone rather than forcing every stone into a predetermined mould.</p></article>
        <article><small>03</small><h3>Local craft, visible process</h3><p>Connect sourcing, cutting, design and production stages through useful updates and carefully documented approvals.</p></article>
      </section>
      <section className="about-cta"><h2>Discover the journey or begin the jewellery brief.</h2><div><Link className="button button-light" to="/journeys">View journeys <ArrowRight /></Link><Link className="button button-glass" to="/designs">Explore bespoke</Link></div></section>
    </main>
  );
}
