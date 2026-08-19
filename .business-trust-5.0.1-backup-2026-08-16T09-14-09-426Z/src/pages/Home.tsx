import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CircleDollarSign,
  FileCheck2,
  Gem,
  Globe2,
  MessageCircle,
  Palette,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';
import type { Product } from '../types';

type KnowledgeKey = 'Colour' | 'Clarity' | 'Cut' | 'Carat' | 'Treatment' | 'Origin' | 'Certification';
const KNOWLEDGE: Array<{ key: KnowledgeKey; label: string; short: string; body: string; icon: typeof Palette }> = [
  { key: 'Colour', label: '01', short: 'Hue · tone · saturation', body: 'Compare the colour you see face-up, how even it is, and how the gemstone behaves in daylight and warmer interior light.', icon: Palette },
  { key: 'Clarity', label: '02', short: 'Inclusions · transparency', body: 'Natural inclusions can be part of a stone’s identity. We focus on beauty, transparency and whether an inclusion affects durability.', icon: ShieldCheck },
  { key: 'Cut', label: '03', short: 'Shape · symmetry · windowing', body: 'A good cut manages colour, brilliance and visual spread. Shape is only the first part of the conversation.', icon: Gem },
  { key: 'Carat', label: '04', short: 'Weight · dimensions', body: 'Carat measures weight, not visible size. Millimetre dimensions explain how the gemstone will actually read in the finished piece.', icon: Ruler },
  { key: 'Treatment', label: '05', short: 'Heated · unheated · disclosed', body: 'Treatment should be clear before a stone is selected because it can influence rarity, value and the questions a buyer should ask.', icon: BadgeCheck },
  { key: 'Origin', label: '06', short: 'Source · laboratory opinion', body: 'Origin is treated as documented information, not guessed from appearance. Laboratory opinions stay attached to the stone profile.', icon: Globe2 },
  { key: 'Certification', label: '07', short: 'Report · identity · disclosure', body: 'A laboratory report can support identification, treatment disclosure and sometimes origin opinion. We keep it beside the gemstone record.', icon: FileCheck2 },
];

const PROCESS = [
  ['01', 'Brief', 'Start with a saved ring, a colour, a family stone, an occasion or simply the feeling you want the piece to carry.'],
  ['02', 'Stone', 'Compare suitable gemstones by colour, dimensions, treatment, documentation and budget.'],
  ['03', 'Design', 'Refine proportions, metal, setting, band and personal details around the chosen stone.'],
  ['04', 'Quotation', 'The catalogue specification keeps its listed price. Changed specifications move into a private quote.'],
  ['05', 'CAD', 'Approve the design direction and proportions before custom manufacture begins.'],
  ['06', 'Craft', 'Metalwork, stone preparation, setting and finishing are completed around the approved brief.'],
  ['07', 'Quality', 'Final checks cover setting security, finish, sizing, documentation and presentation.'],
  ['08', 'Handover', 'Collection or insured delivery, followed by practical care and aftercare guidance.'],
] as const;

const FAQ = [
  ['Is the catalogue price fixed?', 'Yes, where a price is published it applies to the exact published specification. Changing the stone, carat range, metal, setting or other substantial details creates a custom quotation.'],
  ['Can every jewellery piece be customised?', 'Each product has its own Admin-controlled customization set. Typical choices include gemstone, shape, carat direction, metal, setting, band, ring size and engraving.'],
  ['Can I begin with a loose gemstone?', 'Yes. A gemstone can be the starting point for a ring, pendant, earrings or another suitable piece. The selected stone is carried into the enquiry and quote workflow.'],
  ['What happens after I request a quote?', 'Your exact configuration is stored in Admin and emailed to the studio. The team can confirm the stone, assemble line-item pricing, send a private proposal and continue through approval, CAD, production and delivery.'],
] as const;

function money(product?: Product) {
  const value = Number(product?.price || 0);
  if (!value) return 'Price on request';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: product?.currency || 'USD', maximumFractionDigits: 0 }).format(value); }
  catch { return `${product?.currency || 'USD'} ${value.toLocaleString()}`; }
}

function marquee(label: string) {
  return <div className="ref-marquee" aria-hidden="true"><div className="ref-marquee-track">{Array.from({ length: 6 }).map((_, index) => <span key={index}>{label}<i>✳</i></span>)}</div></div>;
}

export default function Home() {
  const { products, gems, journeys, stories, posts, reviews, settings } = useContent();
  const featuredProducts = (products.some((item) => item.featured) ? products.filter((item) => item.featured) : products).slice(0, 4);
  const featuredGems = (gems.some((item) => item.featured) ? gems.filter((item) => item.featured) : gems).slice(0, 4);
  const featuredJourneys = (journeys.some((item) => item.featured) ? journeys.filter((item) => item.featured) : journeys).slice(0, 4);
  const featuredPosts = (posts.some((item) => item.featured) ? posts.filter((item) => item.featured) : posts).slice(0, 4);
  const primaryProduct = featuredProducts[0] || products[0];
  const primaryGem = featuredGems[0] || gems[0];
  const story = stories[0];

  const [knowledge, setKnowledge] = useState<KnowledgeKey>('Colour');
  const [processOpen, setProcessOpen] = useState(0);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const activeKnowledge = KNOWLEDGE.find((item) => item.key === knowledge) || KNOWLEDGE[0];
  const ActiveKnowledgeIcon = activeKnowledge.icon;

  return <main className="ref-site ref-home">
    <section className="ref-hero ref-shell" data-ref-reveal>
      <div className="ref-hero-film">
        <video autoPlay muted loop playsInline poster={settings.heroPoster}><source src={settings.heroVideo} type="video/mp4" /></video>
        <div className="ref-film-overlay" />
        <div className="ref-hero-copy ref-hero-copy-overlay">
          <span className="ref-kicker light">NATURAL GEMSTONES · BESPOKE JEWELLERY · SRI LANKA</span>
          <h1>Find the stone.<br /><span>Shape the story.</span></h1>
          <p>Choose a finished jewellery reference, begin with a gemstone, or bring us the idea you have not found anywhere else.</p>
          <div className="ref-actions"><button className="ref-pill-button light" onClick={() => window.dispatchEvent(new CustomEvent('luckgem:open-finder'))}>Find your piece <ArrowRight /></button><button className="ref-text-button light" onClick={() => window.dispatchEvent(new CustomEvent('luckgem:open-aurora'))}>Ask Aurora</button></div>
        </div>
        <Link className="ref-hero-card ref-hero-card-overlay" to={primaryGem ? `/gemstones/${primaryGem.slug || primaryGem.id}` : '/gemstones'}>
          <div className="ref-hero-card-media"><SmartImage src={primaryGem?.image || settings.heroPoster} alt={primaryGem?.name || 'Featured gemstone'} fallbackLabel="Featured stone unavailable" /></div>
          <div><span>STONE PROFILE</span><strong>{primaryGem?.name || 'Ceylon sapphire'}</strong><small>{primaryGem ? `${primaryGem.carat} ct · ${primaryGem.shape}` : 'Selected in Sri Lanka'}</small></div>
          <ArrowUpRight />
        </Link>
        <div className="ref-film-label"><span>LUCKGEM / SRI LANKA</span><strong>Stone → design → craft</strong></div>
      </div>
      <div className="ref-trust-strip">
        <span><Star size={13} /> Google reviews</span><span><Star size={13} /> Trustpilot</span><span><FileCheck2 size={13} /> Gem reports</span><span><CircleDollarSign size={13} /> Fixed / quote pricing</span><span><Globe2 size={13} /> Worldwide enquiries</span>
      </div>
    </section>

    <section className="ref-proof ref-shell" data-ref-reveal>
      <div className="ref-proof-heading"><span className="ref-kicker">A PRIVATE GEMSTONE HOUSE</span><h2>Begin with the part that already feels certain.</h2><p>It might be a shade of blue, an old family stone, a ring you saved months ago or the person you are buying for. We can build the rest around that.</p></div>
      <div className="ref-proof-grid">
        <article className="ref-proof-card dark"><div className="ref-proof-icon"><Gem /></div><div><small>STONE-LED</small><strong>A finished piece can grow naturally around one exact gemstone.</strong><Link to="/gemstones">Browse stones <ArrowRight /></Link></div></article>
        <article className="ref-proof-card collage"><div className="ref-collage-main"><SmartImage src={featuredProducts[1]?.image || primaryProduct?.image || settings.heroPoster} alt="Jewellery reference" fallbackLabel="Jewellery reference unavailable" /></div><div><small>JEWELLERY REFERENCE</small><strong>{featuredProducts[1]?.title || 'Start from a finished direction'}</strong><span>{featuredProducts[1]?.gemstone || 'Change stone, metal and proportions'}</span></div></article>
        <article className="ref-proof-card dial"><div className="ref-dial"><i /><i /><i /><span>LG</span></div><div><small>ONE RULE</small><strong>Change the specification, not the clarity.</strong><p>Exact catalogue piece = fixed price. Changed piece = private quote.</p></div></article>
        <article className="ref-proof-card quote"><Sparkles /><div><small>HUMAN GUIDANCE</small><strong>{story?.title || 'A piece should feel chosen, not assigned.'}</strong><p>{story?.body || 'A real conversation sits behind every custom brief.'}</p></div></article>
      </div>
    </section>

    <section className="ref-work-section" data-ref-reveal>
      {marquee('Jewellery')}
      <div className="ref-shell ref-work-intro"><div><span className="ref-kicker">SELECTED REFERENCES</span><h2>Finished directions. Open possibilities.</h2></div><p>Every piece below is a visual starting point. Keep the exact specification or open it and change what matters.</p></div>
      <div className="ref-shell ref-work-list">
        {featuredProducts.map((product, index) => <Link to={`/designs/${product.slug || product.id}`} className="ref-work-row" key={product.id}>
          <div className="ref-work-index"><small>{String(index + 1).padStart(2, '0')}</small><span>{product.category}</span></div>
          <div className="ref-work-image"><SmartImage src={product.image} alt={product.title} fallbackLabel="Jewellery image unavailable" /><span>{product.productStatus === 'sold' ? 'SOLD' : 'REFERENCE'}</span></div>
          <div className="ref-work-title"><h3>{product.title}</h3><p>{product.gemstone}</p></div>
          <div className="ref-work-spec"><small>{product.shape}</small><strong>{money(product)}</strong><ArrowUpRight /></div>
        </Link>)}
      </div>
      <div className="ref-shell ref-section-end"><Link className="ref-pill-button dark" to="/designs">View all jewellery <ArrowRight /></Link></div>
    </section>

    <section className="ref-dark ref-capability" data-ref-reveal>
      <div className="ref-shell ref-capability-grid ref-capability-no-config">
        <div className="ref-capability-copy"><span className="ref-kicker light">CUSTOMIZATION HAPPENS ON THE PIECE</span><h2>Open a jewellery reference. Then change exactly what matters.</h2><p>The homepage does not ask you to configure a ring out of context. Customization lives inside each product page, beside the actual design, gallery, stone information and fixed catalogue specification.</p><ol><li><span>01</span>Find a jewellery reference</li><li><span>02</span>Open the product and customize it</li><li><span>03</span>Send the exact specification for a quote</li></ol><Link className="ref-pill-button light" to="/designs">Choose a piece to customize <ArrowRight /></Link></div>
        <Link className="ref-capability-reference" to={primaryProduct ? `/designs/${primaryProduct.slug || primaryProduct.id}` : '/designs'}><SmartImage src={primaryProduct?.image || settings.heroPoster} alt={primaryProduct?.title || 'Jewellery reference'} fallbackLabel="Jewellery image unavailable" /><div><small>OPEN A PRODUCT</small><h3>{primaryProduct?.title || 'Choose a jewellery reference'}</h3><p>{primaryProduct?.gemstone || 'The full customization controls live inside the product page.'}</p><span>View product & customize <ArrowUpRight /></span></div></Link>
      </div>
    </section>

    <section className="ref-dark ref-manifesto" data-ref-reveal>
      <div className="ref-shell ref-manifesto-grid">
        <figure><SmartImage src={story?.image || featuredProducts[1]?.image || settings.heroPoster} alt={story?.title || 'LuckGem story'} fallbackLabel="Story image unavailable" /><figcaption>{story?.eyebrow || 'A customer story'}</figcaption></figure>
        <div><span className="ref-kicker light">WHY THIS WORKS DIFFERENTLY</span><h2>A gemstone should feel chosen, not assigned.</h2><p>{story?.body || 'The useful part of customization is not having endless controls. It is having enough information to make a choice that feels personal and informed.'}</p><Link className="ref-text-link light" to="/about">About LuckGem <ArrowRight /></Link></div>
      </div>
      <div className="ref-shell ref-principle-row"><article><Gem /><small>Stone-led</small><p>Build around an actual gemstone.</p></article><article><FileCheck2 /><small>Documented</small><p>Keep treatment, origin and reports visible.</p></article><article><Palette /><small>Designable</small><p>Change proportions without losing the reference.</p></article><article><MessageCircle /><small>Human</small><p>A studio replies to every custom quote.</p></article></div>
    </section>

    <section className="ref-knowledge" id="four-cs-plus-three" data-ref-reveal>
      <div className="ref-shell ref-knowledge-grid">
        <div className="ref-knowledge-copy"><span className="ref-kicker">THE 4Cs + 3</span><h2>Seven questions before a coloured gemstone becomes jewellery.</h2><p>For coloured gemstones, the traditional four Cs are useful—but treatment, origin and certification deserve equal visibility.</p>
          <div className="ref-knowledge-list">{KNOWLEDGE.map((item) => <button key={item.key} className={knowledge === item.key ? 'active' : ''} onClick={() => setKnowledge(item.key)}><small>{item.label}</small><span>{item.key}</span><em>{item.short}</em><ArrowRight /></button>)}</div>
        </div>
        <div className="ref-knowledge-visual">
          <SmartImage src={primaryGem?.image || settings.heroPoster} alt={primaryGem?.name || 'Ceylon gemstone'} fallbackLabel="Gemstone image unavailable" />
          <div className="ref-knowledge-card" key={activeKnowledge.key}><ActiveKnowledgeIcon /><small>{activeKnowledge.label} / {activeKnowledge.key.toUpperCase()}</small><h3>{activeKnowledge.short}</h3><p>{activeKnowledge.body}</p><Link to="/learn">Read the full guide <ArrowRight /></Link></div>
          <div className="ref-knowledge-stone"><small>STONE</small><strong>{primaryGem?.name || 'Ceylon sapphire'}</strong><span>{primaryGem ? `${primaryGem.carat} ct · ${primaryGem.origin}` : 'Sri Lanka'}</span></div>
        </div>
      </div>
    </section>

    <section className="ref-experiences" data-ref-reveal>
      {marquee('Experiences')}
      <div className="ref-shell ref-experience-head"><div><span className="ref-kicker">PROOF, NOT DECORATION</span><h2>Reviews and customer stories belong in the same conversation as the jewellery.</h2></div><p>Google, Trustpilot and regional profiles stay source-linked. Longer stories explain what choosing and commissioning a piece actually felt like.</p></div>
      <div className="ref-review-viewport"><div className="ref-review-track">
        {[...reviews, ...reviews].map((review, index) => <a key={`${review.id}-${index}`} className={`ref-review-card ${review.isDemo ? 'demo' : ''}`} href={review.profileUrl || undefined} target={review.profileUrl ? '_blank' : undefined} rel="noreferrer">
          <span>{review.isDemo ? 'SAMPLE REVIEW · NOT VERIFIED' : review.platform}</span>
          <strong>{review.quote || (review.rating ? `${review.rating.toFixed(1)} / 5` : 'Source-linked')}</strong>
          <p>{review.isDemo ? `${review.customerName || 'Sample client'} · ${review.region || 'Demo content'}` : (review.reviewCount ? `${review.reviewCount.toLocaleString()} public reviews` : review.label || 'Profile connection ready')}</p>
          <small>{review.isDemo ? 'Temporary CMS content' : (review.region || 'International')} {!review.isDemo && <ArrowUpRight />}</small>
        </a>)}
      </div></div>
    </section>

    <section className="ref-cinema" data-ref-reveal>
      <div className="ref-cinema-media"><video autoPlay muted loop playsInline poster={featuredJourneys[0]?.image || settings.heroPoster}><source src={settings.heroVideo} type="video/mp4" /></video><div className="ref-cinema-overlay" /><div className="ref-cinema-copy"><span className="ref-kicker light">INTELLIGENCE BY HAND</span><h2>From rough material to a finished object, every decision leaves a trace.</h2><Link className="ref-pill-button light" to="/journeys">Explore Sri Lanka <ArrowRight /></Link></div></div>
    </section>

    <section className="ref-dark ref-process" data-ref-reveal>
      <div className="ref-shell ref-process-grid">
        <div className="ref-process-copy"><span className="ref-kicker light">THE COMMISSION</span><h2>From first reference to finished piece.</h2><p>The process is visible because trust is easier when you know what happens next.</p></div>
        <div className="ref-process-list">{PROCESS.map(([number, title, body], index) => <button className={processOpen === index ? 'active' : ''} onClick={() => setProcessOpen(index)} key={number}><div><small>{number}</small><strong>{title}</strong><span>{processOpen === index ? '−' : '+'}</span></div><p>{body}</p></button>)}</div>
      </div>
    </section>

    <section className="ref-world" data-ref-reveal>
      <div className="ref-shell ref-world-head"><div><span className="ref-kicker">OUR WORLD</span><h2>Gemstones are physical. The context should feel physical too.</h2></div><p>Private journeys, local sourcing context and workshop stories bring the material world of gemstones back into the digital experience.</p></div>
      <div className="ref-shell ref-world-grid">{featuredJourneys.map((journey, index) => <Link to={`/journeys/${journey.id}`} key={journey.id} className="ref-world-card"><SmartImage src={journey.image} alt={journey.title} fallbackLabel="Journey image unavailable" /><span>{String(index + 1).padStart(2, '0')}</span><div><small>{journey.tag}</small><h3>{journey.title}</h3><p>{journey.duration}</p><ArrowUpRight /></div></Link>)}</div>
    </section>

    <section className="ref-start" data-ref-reveal>
      {marquee('Ways to begin')}
      <div className="ref-shell ref-start-grid">
        <article><small>01 / READY PIECE</small><h3>Keep the exact reference.</h3><strong>Fixed</strong><p>When the published piece has a price, the exact specification keeps it.</p><Link to="/designs">Browse jewellery <ArrowRight /></Link></article>
        <article><small>02 / CUSTOM VERSION</small><h3>Change the specification.</h3><strong>Quoted</strong><p>Stone, carat, metal and setting changes are saved and quoted by the studio.</p><Link to="/create">Customize a piece <ArrowRight /></Link></article>
        <article className="dark"><small>03 / STONE-LED</small><h3>Choose the gemstone first.</h3><strong>Sourced</strong><p>Start with a documented loose stone and design the jewellery around it.</p><Link to="/gemstones">Browse gemstones <ArrowRight /></Link></article>
        <article><small>04 / PRIVATE JOURNEY</small><h3>Come closer to the source.</h3><strong>Sri Lanka</strong><p>Private gem journeys connect sourcing, people and place.</p><Link to="/journeys">Explore journeys <ArrowRight /></Link></article>
      </div>
    </section>

    <section className="ref-faq" data-ref-reveal>
      <div className="ref-shell ref-faq-grid"><div><span className="ref-kicker">QUESTIONS</span><h2>Everything useful before you start.</h2><button className="ref-pill-button dark" onClick={() => setInquiryOpen(true)}>Ask the studio <ArrowRight /></button></div><div>{FAQ.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}</div></div>
    </section>

    <section className="ref-insights" data-ref-reveal>
      {marquee('Journal')}
      <div className="ref-shell ref-insight-head"><div><span className="ref-kicker">FIELD NOTES</span><h2>Useful reading before an expensive decision.</h2></div><Link className="ref-pill-button dark" to="/journal">All journal notes <ArrowRight /></Link></div>
      <div className="ref-shell ref-insight-grid">{featuredPosts.map((post, index) => <Link className={`ref-insight-card ${index === 1 ? 'dark' : ''}`} to={`/journal/${post.slug || post.id}`} key={post.id}><SmartImage src={post.image} alt={post.title} fallbackLabel="Journal image unavailable" /><div><small>{post.category || 'Journal'} · {post.readTime || '6 min'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><ArrowUpRight /></div></Link>)}</div>
    </section>

    <QuickInquiry open={inquiryOpen} onClose={() => setInquiryOpen(false)} subject="Private consultation" itemType="general" requestedAction="general" />
  </main>;
}
