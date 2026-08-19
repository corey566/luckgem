import { useState } from 'react';
import { ArrowRight, Gem, Image, MessageCircle, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';
import SmartImage from '../components/SmartImage';

const FLOW = [
  ['01', 'Reference', 'Choose a LuckGem jewellery reference and keep its overall character.'],
  ['02', 'Specification', 'Change the gemstone, size direction, metal, setting, band or personal detail.'],
  ['03', 'Enquiry', 'The exact selections are saved in Admin and emailed to the studio.'],
  ['04', 'Quote', 'The studio can assemble stone, metal, CAD, accents, certification and delivery into a line-item quotation.'],
  ['05', 'Approval', 'The customer reviews the private proposal and accepts the quotation before production moves forward.'],
] as const;

export default function Create() {
  const { products, gems, settings } = useContent();
  const [inquiry, setInquiry] = useState(false);
  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">CREATE / PRIVATE COMMISSION</span><h1>Start from the thing you already know.</h1></div><p>A finished ring, a loose gemstone, a screenshot or a family piece can all become the first line of a brief. The system preserves that context when the enquiry reaches Admin.</p></section>

    <section className="ref-shell ref-catalogue ref-occasion-grid" data-ref-reveal>
      <article className="ref-card" id="catalogue-led"><div className="ref-card-media"><SmartImage src={products[0]?.image || settings.heroPoster} alt="Customize a jewellery reference" fallbackLabel="Jewellery reference unavailable" /></div><div className="ref-card-copy"><small>01 / CATALOGUE-LED</small><h2>Customize a LuckGem piece.</h2><p>Keep the design direction and change the stone, carat range, metal, setting or sizing.</p><div className="ref-card-meta"><Link className="ref-text-link" to="/designs">Browse jewellery <ArrowRight /></Link><SlidersHorizontal size={18} /></div></div></article>
      <article className="ref-card" id="stone-led"><div className="ref-card-media"><SmartImage src={gems[0]?.image || settings.heroPoster} alt="Build around a gemstone" fallbackLabel="Gemstone image unavailable" /></div><div className="ref-card-copy"><small>02 / STONE-LED</small><h2>Begin with a gemstone.</h2><p>Select a real stone profile and ask the studio to design the jewellery around its exact proportions.</p><div className="ref-card-meta"><Link className="ref-text-link" to="/gemstones">Browse gemstones <ArrowRight /></Link><Gem size={18} /></div></div></article>
      <article className="ref-card" id="reference-led"><div className="ref-card-media" style={{ background: '#1d1d1b', display: 'grid', placeItems: 'center' }}><Image color="white" size={42} strokeWidth={1.2} /></div><div className="ref-card-copy"><small>03 / REFERENCE-LED</small><h2>Bring your own direction.</h2><p>A saved image, old piece or sketch can become a private brief without pretending it is a ready-made product.</p><div className="ref-card-meta"><button className="ref-text-link" style={{ border: 0, background: 'transparent', padding: 0 }} onClick={() => setInquiry(true)}>Start enquiry <ArrowRight /></button><MessageCircle size={18} /></div></div></article>
    </section>

    <section className="ref-dark ref-process" id="workflow" data-ref-reveal><div className="ref-shell ref-process-grid"><div className="ref-process-copy"><span className="ref-kicker light">ENQUIRY → QUOTE → PRODUCTION</span><h2>A custom workflow that remains legible.</h2><p>Customers see what they selected. Admin sees the same record. The quote builder continues from that exact configuration instead of starting again from a blank email.</p></div><div className="ref-process-list">{FLOW.map(([number, title, body]) => <button className="active" key={number}><div><small>{number}</small><strong>{title}</strong><span>→</span></div><p style={{ maxHeight: 120, opacity: 1, padding: '0 38px 22px' }}>{body}</p></button>)}</div></div></section>

    <section className="ref-faq" data-ref-reveal><div className="ref-shell ref-faq-grid"><div><span className="ref-kicker">READY TO START</span><h2>You do not need a complete specification.</h2><button className="ref-pill-button dark" onClick={() => setInquiry(true)}>Start a private brief <ArrowRight /></button></div><div><details open><summary>What should I send first?<span>+</span></summary><p>Send the part you know: a product reference, gemstone, screenshot, occasion, deadline, ring size or colour direction. The studio can help structure the rest.</p></details><details><summary>Will a custom version have the same price?<span>+</span></summary><p>No promise is made unless the specification is unchanged. Custom work receives a separate studio quotation.</p></details><details><summary>Will my choices be visible in Admin?<span>+</span></summary><p>Yes. The selected reference and configuration are stored with the enquiry so the studio can review the same data the customer saw.</p></details></div></div></section>

    <QuickInquiry open={inquiry} onClose={() => setInquiry(false)} subject="New custom jewellery brief" requestedAction="custom-quote" />
  </main>;
}
