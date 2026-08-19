import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

export default function Journeys() {
  const { journeys, settings } = useContent();
  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">SRI LANKA / PRIVATE GEM JOURNEYS</span><h1>See where the material story begins.</h1></div><p>Private journeys connect gemstones to place, people and process. They are not a sightseeing add-on: the context strengthens the credibility of the jewellery and gemstone experience.</p></section>

    <section className="ref-shell ref-world-grid ref-journey-grid" data-ref-reveal>{journeys.map((journey, index) => <Link to={`/journeys/${journey.id}`} key={journey.id} className="ref-world-card"><SmartImage src={journey.image} alt={journey.title} fallbackLabel="Journey image unavailable" /><span>{String(index + 1).padStart(2, '0')}</span><div><small>{journey.tag}</small><h3>{journey.title}</h3><p>{journey.duration} · {journey.group}</p><ArrowRight /></div></Link>)}</section>

    <section className="ref-cinema" data-ref-reveal><div className="ref-cinema-media"><video autoPlay muted loop playsInline poster={journeys[0]?.image || settings.heroPoster}><source src={settings.heroVideo} type="video/mp4" /></video><div className="ref-cinema-overlay" /><div className="ref-cinema-copy"><span className="ref-kicker light">PRIVATE / LOCAL / DOCUMENTED</span><h2>Gemstones make more sense when the place is visible.</h2><Link className="ref-pill-button light" to="/contact"><MapPin size={14} /> Ask about a journey</Link></div></div></section>
  </main>;
}
