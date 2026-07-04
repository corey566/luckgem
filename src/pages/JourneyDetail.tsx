import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, MapPin, MessageCircle, Users, X } from 'lucide-react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';

export default function JourneyDetail() {
  const { id } = useParams();
  const { journeys } = useContent();
  const journey = journeys.find((item) => item.id === id);
  const [open, setOpen] = useState(false);
  if (!journey) return <main className="state-page"><div><h1>Journey not found.</h1><Link to="/journeys">Back to journeys</Link></div></main>;
  return (
    <main className="journey-detail">
      <Link className="back-link light" to="/journeys"><ArrowLeft /> All gem journeys</Link>
      <section className="journey-detail-hero"><img src={journey.image} alt={journey.title} /><div className="journey-detail-overlay"><span className="eyebrow">{journey.tag}</span><h1>{journey.title}</h1><p>{journey.summary}</p><div><span><Clock /> {journey.duration}</span><span><MapPin /> {journey.pickup}</span><span><Users /> {journey.group}</span></div></div></section>
      <section className="journey-detail-body">
        <div className="journey-main">
          <span className="eyebrow">Suggested sequence</span>
          <h2>A clear structure with room for discovery.</h2>
          <p className="journey-lead">The final order can change according to opening times, operating conditions, weather and the guest’s main interests. Every stop is reconfirmed before departure.</p>
          <div className="timeline-list">{journey.highlights.map((item, index) => <article key={item}><small>{String(index + 1).padStart(2, '0')}</small><div><h3>{item}</h3><p>Access, timing and host availability are confirmed in the final itinerary rather than assumed.</p></div></article>)}</div>
          <div className="journey-inclusion-grid"><section><h3>Included</h3>{journey.included.map((item) => <p key={item}><Check /> {item}</p>)}</section><section><h3>Not included</h3>{(journey.excluded || []).map((item) => <p key={item}><X /> {item}</p>)}</section></div>
        </div>
        <aside className="journey-book-card"><span>Planning estimate from</span><strong>${journey.usd}</strong><b>LKR {journey.lkr.toLocaleString()}</b><p>Final pricing is confirmed after pickup, date, group and access requirements are checked.</p><hr /><h3>Before confirmation</h3><p><Check /> Date and pickup availability</p><p><Check /> Physical-access needs</p><p><Check /> Workshop and specialist access</p><p><Check /> Written inclusions and exclusions</p><button className="button button-dark button-wide" onClick={() => setOpen(true)}><MessageCircle /> Check dates on WhatsApp</button><small>{journey.notes}</small></aside>
      </section>
      <QuickInquiry open={open} onClose={() => setOpen(false)} subject={`Journey enquiry: ${journey.title}`} itemId={journey.id} />
    </main>
  );
}
