import { Link } from 'react-router-dom';
import { ArrowRight, FileCheck2, Gem, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

export default function About() {
  const { pages, stories, settings } = useContent();
  const page = pages.find((item) => item.slug === 'about');
  const story = stories[0];
  return <main className="ref-editorial">
    <section className="ref-shell ref-editorial-hero" data-ref-reveal><SmartImage src={page?.image || story?.image || settings.heroPoster} alt="LuckGem Sri Lanka" fallbackLabel="Studio image unavailable" /><div><span className="ref-kicker">OUR STORY / SRI LANKA</span><h1>{page?.hero || 'A local gem story, designed for the world.'}</h1><p>LuckGem brings gemstone context, made-to-order jewellery and private consultation into one connected studio experience.</p></div></section>
    <section className="ref-shell ref-editorial-body" data-ref-reveal><aside><span className="ref-kicker">WHY LUCKGEM EXISTS</span><h2>A beautiful stone is only the beginning.</h2></aside><div className="ref-editorial-copy">{(page?.body || []).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div></section>
    <section className="ref-dark ref-manifesto" data-ref-reveal><div className="ref-shell ref-principle-row" style={{ marginTop: 0 }}><article><Gem /><small>Stone-led</small><p>Design around actual gemstone proportions.</p></article><article><FileCheck2 /><small>Documented</small><p>Keep treatment, origin and reports visible.</p></article><article><MessageCircle /><small>Human</small><p>A studio conversation remains part of the digital journey.</p></article><article><ArrowRight /><small>Connected</small><p>Products, enquiries, quotes and Admin share the same record.</p></article></div></section>
    <section className="ref-faq" data-ref-reveal><div className="ref-shell ref-faq-grid"><div><span className="ref-kicker">COME WITH A QUESTION</span><h2>Start before the brief feels complete.</h2><Link className="ref-pill-button dark" to="/contact">Contact the studio <ArrowRight /></Link></div><div><details open><summary>What makes LuckGem different?<span>+</span></summary><p>The site treats gemstones, jewellery references, education and custom quotations as parts of one system rather than separate marketing pages.</p></details><details><summary>Can I visit Sri Lanka?<span>+</span></summary><p>Private gem journeys can connect sourcing context, gemstone education and jewellery consultation depending on your interests.</p></details></div></div></section>
  </main>;
}
