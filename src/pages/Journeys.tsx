import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Gem, MapPin, ShieldCheck, Users } from 'lucide-react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';

export default function Journeys() {
  const { journeys } = useContent();
  const [open, setOpen] = useState(false);
  return (
    <main className="page-shell">
      <section className="page-hero journey-page-hero">
        <div><span className="eyebrow">Private Sri Lankan itineraries</span><h1>Follow the gemstone<br /><em>from earth to craft.</em></h1><p>Carefully paced journeys for curious travellers, couples, jewellery clients and collectors. Each itinerary is adapted to access, weather, interests and the starting location.</p><button className="button button-light" onClick={() => setOpen(true)}>Plan a custom itinerary</button></div>
        <img src="https://images.pexels.com/photos/6263066/pexels-photo-6263066.jpeg?auto=compress&cs=tinysrgb&w=1800" alt="Sri Lankan gemstone journey" />
      </section>

      <section className="journey-intro section">
        <div><span className="eyebrow">What makes it different</span><h2>Access with context—not a pressured shopping stop.</h2></div>
        <div className="journey-intro-points"><article><ShieldCheck /><h3>Private and adaptable</h3><p>Group size, pickup, physical activity and specialist depth can be adjusted before confirmation.</p></article><article><Gem /><h3>Education first</h3><p>Learn recovery, cutting, treatment disclosure, dimensions and documentation before viewing optional stones.</p></article><article><MapPin /><h3>Locally grounded</h3><p>Routes are confirmed around real operating conditions rather than promising access that may not be available.</p></article></div>
      </section>

      <section className="journey-list">
        {journeys.map((journey, index) => (
          <article className="journey-row" key={journey.id}>
            <div className="journey-number">{String(index + 1).padStart(2, '0')}</div>
            <Link className="journey-row-image" to={`/journeys/${journey.id}`}><img src={journey.image} alt={journey.title} /><span>{journey.tag}</span></Link>
            <div className="journey-row-copy"><h2>{journey.title}</h2><p>{journey.summary}</p><div className="journey-facts"><span><Clock /> {journey.duration}</span><span><MapPin /> {journey.pickup}</span><span><Users /> {journey.group}</span></div></div>
            <div className="journey-price"><small>Planning estimate from</small><strong>${journey.usd}</strong><span>LKR {journey.lkr.toLocaleString()}</span><Link to={`/journeys/${journey.id}`}>Explore itinerary <ArrowRight /></Link></div>
          </article>
        ))}
      </section>
      <section className="journey-disclaimer"><strong>Purchasing a gemstone is always optional.</strong><p>Published prices are editable planning estimates. The final quotation depends on pickup, duration, access, transport, accommodation and specialist requirements. Gemstones, laboratory reports and jewellery production are separate.</p></section>
      <QuickInquiry open={open} onClose={() => setOpen(false)} subject="Custom Sri Lanka gem itinerary" />
    </main>
  );
}

