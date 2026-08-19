import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';
import SmartImage from '../components/SmartImage';

export default function JourneyDetail() {
  const { id } = useParams();
  const { journeys } = useContent();
  const journey = journeys.find((item) => item.id === id);
  const [inquiry, setInquiry] = useState(false);
  if (!journey) return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">JOURNEY</span><h1>Journey not found.</h1></div><Link className="ref-pill-button dark" to="/journeys"><ArrowLeft /> Back to journeys</Link></section></main>;

  return <main className="ref-editorial">
    <div className="ref-shell"><Link className="ref-text-link" to="/journeys"><ArrowLeft size={13} /> All journeys</Link></div>
    <section className="ref-shell ref-editorial-hero" data-ref-reveal><SmartImage src={journey.image} alt={journey.title} fallbackLabel="Journey image unavailable" /><div><span className="ref-kicker">{journey.tag} / {journey.duration}</span><h1>{journey.title}</h1><p>{journey.summary}</p><div className="ref-actions"><button className="ref-pill-button dark" onClick={() => setInquiry(true)}><MessageCircle size={14} /> Enquire about this journey</button></div></div></section>
    <section className="ref-shell ref-spec-section" data-ref-reveal><div className="ref-spec-head"><div><span className="ref-kicker">JOURNEY DOSSIER</span><h2>What the day actually includes.</h2></div><p>{journey.notes}</p></div><div className="ref-spec-grid"><div><small>Duration</small><strong>{journey.duration}</strong></div><div><small>Pickup</small><strong>{journey.pickup}</strong></div><div><small>Group</small><strong>{journey.group}</strong></div><div><small>Guide price</small><strong>{journey.usd ? `USD ${journey.usd.toLocaleString()}` : 'Private quote'}</strong></div>{journey.highlights.map((item, index) => <div key={item}><small>Highlight {String(index + 1).padStart(2, '0')}</small><strong>{item}</strong></div>)}</div></section>
    <section className="ref-dark ref-process" data-ref-reveal><div className="ref-shell ref-process-grid"><div className="ref-process-copy"><span className="ref-kicker light">INCLUDED</span><h2>Built around the reason you are coming.</h2><p>Before confirming, the studio can tailor timing and focus around collecting, jewellery, sourcing education or a specific gemstone interest.</p></div><div className="ref-process-list">{journey.included.map((item, index) => <button className="active" key={item}><div><small>{String(index + 1).padStart(2, '0')}</small><strong>{item}</strong><span>→</span></div></button>)}</div></div></section>
    <QuickInquiry open={inquiry} onClose={() => setInquiry(false)} subject={`Journey enquiry: ${journey.title}`} itemId={journey.id} itemType="journey" requestedAction="journey" configuration={{ Journey: journey.title, Duration: journey.duration, Group: journey.group }} />
  </main>;
}
