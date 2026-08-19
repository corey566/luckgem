import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, FileCheck2, Gem, Globe2, Palette, Ruler, ShieldCheck } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';
import CertificationSection from '../components/CertificationSection';

const ITEMS = [
  ['Colour', 'Hue · tone · saturation', 'Colour is more than a name. Compare hue, tone, saturation, distribution and how the stone responds to different light.', Palette],
  ['Clarity', 'Inclusions · transparency', 'Natural inclusions can help establish character and identity. The important issue is how they affect transparency, beauty and durability.', ShieldCheck],
  ['Cut', 'Shape · symmetry · windowing', 'Cut influences colour, brilliance, visual spread and how confidently the gemstone sits in a setting.', Gem],
  ['Carat', 'Weight · dimensions', 'Carat is weight. Millimetre measurements explain visible size and help the jeweller design around the actual proportions.', Ruler],
  ['Treatment', 'Heated · unheated · disclosed', 'Treatment should be clearly stated because it can affect rarity, value and the questions a buyer should ask.', BadgeCheck],
  ['Origin', 'Source · laboratory opinion', 'Origin should be treated as evidence-based information. When a laboratory opinion exists, it remains attached to the stone profile.', Globe2],
  ['Certification', 'Report · identity · disclosure', 'A laboratory report can support identity, treatment disclosure and sometimes origin opinion. It is one part of an informed purchase.', FileCheck2],
] as const;

export default function Learn() {
  const { gems, posts, settings } = useContent();
  const [active, setActive] = useState(0);
  const [name, short, body, Icon] = ITEMS[active];
  const gem = gems[0];
  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">KNOWLEDGE / BUY WITH CONTEXT</span><h1>Useful information before an expensive decision.</h1></div><p>LuckGem’s learning system connects gemstone quality, disclosure, jewellery construction and care directly to the products and stones that customers are considering.</p></section>

    <section className="ref-knowledge" id="four-cs-plus-three" data-ref-reveal><div className="ref-shell ref-knowledge-grid"><div className="ref-knowledge-copy"><span className="ref-kicker">THE 4Cs + 3</span><h2>Seven questions worth asking.</h2><p>The four Cs remain a useful starting point. For coloured gemstones, treatment, origin and certification should stay visible too.</p><div className="ref-knowledge-list">{ITEMS.map((item, index) => <button key={item[0]} className={index === active ? 'active' : ''} onClick={() => setActive(index)}><small>{String(index + 1).padStart(2, '0')}</small><span>{item[0]}</span><em>{item[1]}</em><ArrowRight /></button>)}</div></div><div className="ref-knowledge-visual"><SmartImage src={gem?.image || settings.heroPoster} alt={gem?.name || 'Gemstone'} fallbackLabel="Gemstone image unavailable" /><div className="ref-knowledge-card" key={name}><Icon /><small>{String(active + 1).padStart(2, '0')} / {name.toUpperCase()}</small><h3>{short}</h3><p>{body}</p></div><div className="ref-knowledge-stone"><small>REFERENCE STONE</small><strong>{gem?.name || 'Ceylon sapphire'}</strong><span>{gem ? `${gem.carat} ct · ${gem.origin}` : 'Sri Lanka'}</span></div></div></div></section>

    <section className="ref-shell ref-spec-section" id="gemstones" data-ref-reveal><div className="ref-spec-head"><div><span className="ref-kicker">LEARNING PATHS</span><h2>Move from question to object.</h2></div><p>Educational pages should not sit in a disconnected blog. They should help the reader compare a real gemstone, jewellery reference or custom brief.</p></div><div className="ref-spec-grid"><div><small>01</small><strong>Gemstone colour and quality</strong></div><div><small>02</small><strong>Treatments and disclosure</strong></div><div><small>03</small><strong>Origin and laboratory reports</strong></div><div><small>04</small><strong>Settings, metals and construction</strong></div><div><small>05</small><strong>Ring sizing and wearability</strong></div><div><small>06</small><strong>Care and ownership</strong></div><div><small>07</small><strong>Sri Lankan gemstone context</strong></div><div><small>08</small><strong>Buying and quotation guides</strong></div></div></section>

    <CertificationSection />

    <section className="ref-shell ref-cert-library-banner"><div><span className="ref-kicker">50 CERTIFICATION GUIDES</span><h2>Report verification, treatment, origin and laboratories—without the jargon wall.</h2><p>Use the certification library to understand what a report means, what it does not mean, and how LuckGem keeps documentation attached to the correct stone.</p></div><Link className="ref-pill-button dark" to="/learn/certification">Explore all 50 topics <ArrowRight /></Link></section>

    <section className="ref-insights" data-ref-reveal><div className="ref-shell ref-insight-head"><div><span className="ref-kicker">JOURNAL</span><h2>Go deeper where it matters.</h2></div><Link className="ref-pill-button dark" to="/journal">All field notes <ArrowRight /></Link></div><div className="ref-shell ref-insight-grid">{posts.slice(0, 3).map((post, index) => <Link className={`ref-insight-card ${index === 1 ? 'dark' : ''}`} to={`/journal/${post.slug || post.id}`} key={post.id}><SmartImage src={post.image} alt={post.title} fallbackLabel="Journal image unavailable" /><div><small>{post.category || 'Journal'} · {post.readTime || '6 min'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><ArrowRight /></div></Link>)}</div></section>
  </main>;
}
