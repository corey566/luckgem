import { ArrowRight, Heart, Gift, Sparkles, Gem, RefreshCcw, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

const OCCASIONS = [
  ['Engagement & proposal', 'A ring or gemstone chosen around the person rather than a generic engagement category.', Heart, 'love'],
  ['Wedding & anniversary', 'Bands, sapphires, eternity directions and personal details tied to a shared milestone.', Sparkles, 'love'],
  ['Birthday & graduation', 'A birthstone, colour or wearable piece that can mark a specific chapter.', Gift, 'milestones'],
  ['For yourself', 'Start with the stone, form or colour you have wanted without needing an external occasion.', UserRound, 'personal'],
  ['Heirloom redesign', 'Reset an existing stone or rebuild a piece whose material matters more than its current setting.', RefreshCcw, 'legacy'],
  ['Family gemstone', 'Build new jewellery around a stone already held by the family, with the old context kept visible.', Gem, 'family'],
] as const;

export default function Occasions() {
  const { products } = useContent();
  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">OCCASIONS / DISCOVERY</span><h1>Start with why the piece matters.</h1></div><p>Occasion pages should help people make decisions—not exist as SEO labels. Each path can connect the moment, suitable gemstones, practical wearability and customization choices.</p></section>

    <section className="ref-shell ref-catalogue ref-occasion-grid" data-ref-reveal>{OCCASIONS.map(([title, body, Icon, anchor], index) => <article className="ref-card ref-occasion-card" id={anchor} key={`${title}-${index}`}><div className="ref-card-media ref-occasion-media"><Icon size={42} strokeWidth={1.15} /><span>{String(index + 1).padStart(2, '0')}</span></div><div className="ref-card-copy"><small>OCCASION</small><h2>{title}</h2><p>{body}</p><div className="ref-card-meta"><Link className="ref-text-link" to={`/designs?q=${encodeURIComponent(title.split(' ')[0])}`}>Explore directions <ArrowRight /></Link></div></div></article>)}</section>

    <section className="ref-work-section" data-ref-reveal><div className="ref-shell ref-work-intro"><div><span className="ref-kicker">JEWELLERY TO START FROM</span><h2>The occasion narrows the question. The piece stays personal.</h2></div><p>These references can be opened and customized rather than being treated as fixed “gift products”.</p></div><div className="ref-shell ref-work-list">{products.slice(0, 4).map((product, index) => <Link to={`/designs/${product.slug || product.id}`} className="ref-work-row" key={product.id}><div className="ref-work-index"><small>{String(index + 1).padStart(2, '0')}</small><span>{product.category}</span></div><div className="ref-work-image"><SmartImage src={product.image} alt={product.title} fallbackLabel="Jewellery image unavailable" /></div><div className="ref-work-title"><h3>{product.title}</h3><p>{product.gemstone}</p></div><div className="ref-work-spec"><small>{product.shape}</small><strong>Open reference</strong><ArrowRight /></div></Link>)}</div></section>
  </main>;
}
