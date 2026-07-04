import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Gem, Map, MessageCircle, Sparkles } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';

gsap.registerPlugin(ScrollTrigger);

const PHOTO_STRIP = [
  'https://images.pexels.com/photos/15684184/pexels-photo-15684184.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6263066/pexels-photo-6263066.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/14934582/pexels-photo-14934582.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/12875234/pexels-photo-12875234.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7167017/pexels-photo-7167017.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/36536884/pexels-photo-36536884.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

export default function Home() {
  const { products, gems, journeys, stories, posts, settings } = useContent();
  const root = useRef<HTMLDivElement>(null);
  const process = useRef<HTMLDivElement>(null);
  const [inquiry, setInquiry] = useState(false);
  const [subject, setSubject] = useState('Private consultation');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-kicker, .hero-title span, .hero-intro, .hero-actions', {
        opacity: 0, y: 34, stagger: 0.09, duration: 0.85, ease: 'power3.out', clearProps: 'all'
      });
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
        gsap.from(element, {
          opacity: 0, y: 42, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true }, clearProps: 'all'
        });
      });
      if (process.current) {
        gsap.from(process.current.querySelectorAll('.process-card'), {
          y: 32, opacity: 0, stagger: 0.07, duration: 0.65,
          scrollTrigger: { trigger: process.current, start: 'top 80%', once: true }, clearProps: 'all'
        });
      }
      gsap.to('.hero-video', {
        scale: 1.045,
        scrollTrigger: { trigger: '.hero-shell', start: 'top top', end: 'bottom top', scrub: 1 }
      });
    }, root);
    return () => ctx.revert();
  }, []);

  function open(text: string) { setSubject(text); setInquiry(true); }
  const featuredProducts = products.filter((item) => item.featured).slice(0, 6);
  const featuredGems = (gems.filter((item) => item.featured).length ? gems.filter((item) => item.featured) : gems).slice(0, 5);
  const featuredJourneys = (journeys.filter((item) => item.featured).length ? journeys.filter((item) => item.featured) : journeys).slice(0, 4);

  return <main ref={root} className="home-page">
    <section className="hero-shell">
      <div className="hero-frame">
        <video className="hero-video" autoPlay muted loop playsInline poster={settings.heroPoster}>
          <source src={settings.heroVideo} type="video/mp4" />
        </video>
        <div className="hero-overlay" />
        <div className="hero-corner hero-est">LUCKGEM · SRI LANKA</div>
        <div className="hero-corner hero-edition">BESPOKE / JOURNEYS / PRIVATE</div>
        <div className="hero-copy">
          <span className="hero-kicker"><Sparkles size={15} /> {settings.heroEyebrow}</span>
          <h1 className="hero-title"><span>{settings.heroTitle}</span><span className="outline">{settings.heroOutline}</span></h1>
          <p className="hero-intro">{settings.heroIntro}</p>
          <div className="hero-actions">
            {settings.features.products && <Link className="button button-light" to="/designs">Explore jewellery <ArrowRight /></Link>}
            <button className="button button-glass" onClick={() => open('Bespoke jewellery consultation')}>Private consultation</button>
          </div>
        </div>
        <div className="hero-bottom-left"><span>From stone to finished piece</span><strong>Gemstone guidance · custom design · Sri Lankan craft</strong></div>
        <div className="hero-scroll"><ArrowDown /> Scroll</div>
      </div>
    </section>

    <section className="visual-marquee" aria-label="Jewellery and craftsmanship photography">
      <div className="visual-marquee-track">
        {[...PHOTO_STRIP, ...PHOTO_STRIP].map((image, index) => <figure key={`${image}-${index}`}><img src={image} alt="" loading={index < 4 ? 'eager' : 'lazy'} /></figure>)}
      </div>
    </section>

    <section className="section bento-intro" data-reveal>
      <div className="section-heading"><span className="eyebrow">Two ways into the story</span><h2>Discover the stone. Shape what it becomes.</h2><p>Explore gemstone profiles, commission a personal piece or follow Sri Lanka’s gem story through a private journey.</p></div>
      <div className="bento-two">
        {settings.features.journeys && <Link to="/journeys" className="feature-panel feature-panel-dark"><img src="https://images.pexels.com/photos/6263066/pexels-photo-6263066.jpeg?auto=compress&cs=tinysrgb&w=1800" alt="Jeweller working on a ring" /><div className="feature-copy"><Map /><span>01 · Discover</span><h3>Follow the gem journey.</h3><p>Private itineraries through workshops, gemstone education, sourcing conversations and Sri Lankan culture.</p><b>View journeys <ArrowRight /></b></div></Link>}
        {settings.features.products && <Link to="/designs" className="feature-panel feature-panel-light"><img src="https://images.pexels.com/photos/15684184/pexels-photo-15684184.jpeg?auto=compress&cs=tinysrgb&w=1800" alt="Sapphire ring on an ivory display" /><div className="feature-copy"><Gem /><span>02 · Create</span><h3>Make it personal.</h3><p>Begin with a gemstone, a reference or a story. We refine the proportions, setting and metal around the final brief.</p><b>Explore jewellery <ArrowRight /></b></div></Link>}
      </div>
    </section>

    <section className="section brief-bento" data-reveal>
      <div className="brief-bento-lead">
        <span className="eyebrow">A shorter way to begin</span>
        <h2>One reference is enough.</h2>
        <p>Send a photograph, choose a gemstone direction and tell us when you need it. The detailed questions can follow in conversation.</p>
        <button className="button button-dark" onClick={() => open('Quick custom jewellery enquiry')}>Start a quick enquiry</button>
      </div>
      <div className="brief-bento-image"><img src="https://images.pexels.com/photos/12875234/pexels-photo-12875234.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="Sapphire ring worn on a hand" loading="lazy" /></div>
      <div className="brief-bento-cards">
        {[['01','Show us the idea','A reference image, sketch or piece you already love.'],['02','Choose the character','Gem colour, shape, metal and how bold or subtle it should feel.'],['03','Continue on WhatsApp','A direct conversation replaces a long checkout or complicated form.']].map(([number,title,copy]) => <article key={number}><small>{number}</small><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
    </section>

    {settings.features.gems && <section className="section gem-section" data-reveal><div className="split-heading"><div><span className="eyebrow">Stone-led design</span><h2>Begin with colour.</h2></div><p>Compare gemstone character, proportions, treatment and documentation before choosing a design direction.</p></div><div className="gem-strip">{featuredGems.map((gem,index) => <Link className={`gem-tile gem-tile-${(index % 3) + 1}`} to={`/gemstones/${gem.id}`} key={gem.id}><img src={gem.image} alt={gem.name} loading="lazy" /><div><span>{String(index + 1).padStart(2,'0')} · {gem.caratRange || `${gem.carat} ct`}</span><h3>{gem.name}</h3><p>{gem.shape} · {gem.treatment}</p></div></Link>)}</div></section>}

    <section className="process-section" ref={process}><div className="process-copy"><span className="eyebrow">Earth to heirloom</span><h2>Eight considered stages.</h2><p>From gemstone selection to final delivery, each decision stays connected to the exact stone and the person who will wear it.</p><button className="button button-light" onClick={() => open('Mine-to-masterpiece consultation')}>Discuss the process</button></div><div className="process-track">{['Source','Examine','Select','Cut','Design','Craft','Certify','Deliver'].map((step,index) => <article className="process-card" key={step}><small>0{index + 1}</small><span>{step}</span><i>{index === 7 ? '◆' : '→'}</i></article>)}</div></section>

    {settings.features.products && <section className="section products-section" data-reveal><div className="split-heading"><div><span className="eyebrow">Made-to-order directions</span><h2>Jewellery shaped around the stone.</h2></div><Link to="/designs" className="text-link">View all jewellery <ArrowRight /></Link></div><div className="product-bento">{featuredProducts.map((product,index) => <article className={`product-card product-card-${index + 1}`} key={product.id}><Link to={`/designs/${product.id}`} className="product-image"><img src={product.image} alt={product.title} loading="lazy" /><span>{product.label}</span></Link><div className="product-meta"><small>{product.category}</small><h3>{product.title}</h3><p>{product.gemstone} · {product.carat}</p><button onClick={() => open(product.title)}>Ask about this <MessageCircle size={16} /></button></div></article>)}</div></section>}

    {stories[0] && <section className="case-study" data-reveal><div className="case-images"><img src={stories[0].image} alt={stories[0].title} loading="lazy" /><img src="https://images.pexels.com/photos/6263112/pexels-photo-6263112.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Jeweller measuring a ring" loading="lazy" /></div><div className="case-copy"><span className="eyebrow">{stories[0].eyebrow}</span><h2>{stories[0].title}</h2><p>{stories[0].body}</p><div className="case-steps">{(stories[0].steps || ['Brief','Stone','Proportion','Craft']).map((step,index) => <span key={step}>{String(index + 1).padStart(2,'0')} {step}</span>)}</div><button className="button button-dark" onClick={() => open('Custom jewellery consultation')}>Start with your story</button></div></section>}

    {settings.features.journeys && <section className="section journey-preview" data-reveal><div className="split-heading"><div><span className="eyebrow">Private itineraries</span><h2>Travel through Sri Lanka’s gem story.</h2></div><p>Flexible experiences for first-time visitors, couples, jewellery clients and collectors. Purchasing a gemstone is always optional.</p></div><div className="journey-grid">{featuredJourneys.map((journey) => <Link to={`/journeys/${journey.id}`} className="journey-card" key={journey.id}><img src={journey.image} alt={journey.title} loading="lazy" /><div><span>{journey.tag}</span><h3>{journey.title}</h3><p>{journey.duration}</p><strong>From ${journey.usd} · LKR {journey.lkr.toLocaleString()}</strong></div></Link>)}</div></section>}

    <section className="proof-section" data-reveal><div><span className="eyebrow">Clear before beautiful</span><h2>Details worth asking for.</h2></div><div className="proof-list">{[['Treatment','Heated, unheated and any other treatment should be recorded for the selected stone.'],['Measurements','Millimetre dimensions matter as much as carat weight when planning a setting.'],['Documentation','Certificate details can be reviewed before the final production decision.'],['Aftercare','Sizing, cleaning and maintenance should be discussed before delivery.']].map(([title,copy],index) => <article key={title}><small>0{index + 1}</small><h3>{title}</h3><p>{copy}</p></article>)}</div></section>

    {settings.features.journal && <section className="section journal-section" data-reveal><div className="split-heading"><div><span className="eyebrow">Field notes</span><h2>Learn before you choose.</h2></div><Link className="text-link" to="/journal">Read the journal <ArrowRight /></Link></div><div className="journal-grid">{posts.slice(0,3).map((post,index) => <Link to={`/journal/${post.id}`} key={post.id}><img src={post.image} alt={post.title} loading="lazy" /><span>{post.category || `Journal 0${index + 1}`}</span><h3>{post.title}</h3><p>{post.excerpt}</p></Link>)}</div></section>}

    <section className="final-cta" data-reveal><div><span className="eyebrow">Begin simply</span><h2>Show us the reference. Tell us the moment.</h2><p>We will turn it into a gemstone brief, a journey or a made-to-order jewellery direction.</p></div><button className="round-link round-link-light" onClick={() => open('Start a private LuckGem enquiry')}><MessageCircle /><span>Start on<br />WhatsApp</span></button></section>
    <QuickInquiry open={inquiry} onClose={() => setInquiry(false)} subject={subject} />
  </main>;
}
