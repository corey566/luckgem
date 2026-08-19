import { ArrowRight, ArrowUpRight, Gift, Gem, Heart, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../App';
import SmartImage from './SmartImage';

const CATEGORIES = [
  ['Rings', '/designs?q=ring'],
  ['Pendants', '/designs?q=pendant'],
  ['Necklaces', '/designs?q=necklace'],
  ['Earrings', '/designs?q=earring'],
  ['Wedding', '/designs?q=wedding'],
  ["Men's", '/designs?q=men'],
] as const;

const OCCASIONS = [
  ['Proposal', '/occasions?occasion=engagement'],
  ['Wedding', '/occasions?occasion=wedding'],
  ['Anniversary', '/occasions?occasion=anniversary'],
  ['Birthday', '/occasions?occasion=birthday'],
  ['For myself', '/occasions?occasion=self'],
] as const;

export default function EditorialCommerceSections() {
  const { products, gems, posts, settings } = useContent();
  const engagement = products.find((item) => /engagement/i.test(item.category)) || products[0];
  const wedding = products.find((item) => /wedding/i.test(item.category)) || products[1] || products[0];
  const pendant = products.find((item) => /pendant/i.test(item.category)) || products[2] || products[0];
  const gem = gems.find((item) => /sapphire/i.test(item.name)) || gems[0];
  const latest = posts.slice(-3).reverse();

  return <>
    <section className="lg-commerce-intro ref-shell" data-ref-reveal>
      <div className="lg-commerce-statement">
        <span className="ref-kicker">JEWELLERY, GEMSTONES & COMMISSIONS</span>
        <h2>Pieces for the moments you plan—and the ones that become important later.</h2>
        <p>Browse by jewellery type, begin with a stone, or use an existing design as the starting point for a private commission.</p>
      </div>
      <nav className="lg-category-nav" aria-label="Shop jewellery by category">
        {CATEGORIES.map(([label, url]) => <Link key={label} to={url}><span>{label}</span><ArrowUpRight /></Link>)}
      </nav>
    </section>

    <section className="lg-editorial-pair ref-shell" data-ref-reveal>
      <article className="lg-editorial-feature light">
        <div className="lg-editorial-media"><SmartImage src={engagement?.image || settings.heroPoster} alt={engagement?.title || 'Engagement jewellery'} fallbackLabel="Engagement jewellery" /></div>
        <div className="lg-editorial-copy">
          <span className="ref-kicker">ENGAGEMENT</span>
          <h2>A ring can begin with the person, not the catalogue.</h2>
          <p>Compare finished references, sapphire colours and proportions, then change only the details that need to become yours.</p>
          <div><Link className="ref-pill-button dark" to="/designs?q=engagement">Explore engagement rings <ArrowRight /></Link><Link className="ref-text-button" to="/create">Custom engagement ring</Link></div>
        </div>
      </article>

      <article className="lg-editorial-feature dark">
        <div className="lg-editorial-copy">
          <span className="ref-kicker light">WEDDING</span>
          <h2>Designed to sit together—or simply belong together.</h2>
          <p>Wedding bands can share a metal, profile, gemstone detail or engraving without becoming identical pieces.</p>
          <div><Link className="ref-pill-button light" to="/designs?q=wedding">Explore wedding jewellery <ArrowRight /></Link><Link className="ref-text-button light" to="/journal/wedding-rings-design-decisions">Wedding ring guide</Link></div>
        </div>
        <div className="lg-editorial-media"><SmartImage src={wedding?.image || settings.heroPoster} alt={wedding?.title || 'Wedding jewellery'} fallbackLabel="Wedding jewellery" /></div>
      </article>
    </section>

    <section className="lg-custom-gift ref-shell" data-ref-reveal>
      <article className="lg-custom-card">
        <div className="lg-custom-card-media"><SmartImage src={gem?.image || settings.heroPoster} alt={gem?.name || 'Ceylon sapphire'} fallbackLabel="Featured gemstone" /></div>
        <div className="lg-custom-card-copy"><Sparkles /><span className="ref-kicker">CUSTOMISE A PIECE</span><h2>Bring the reference. Change the stone, metal, proportions or setting.</h2><p>Every product page carries its own allowed customization choices. Changed specifications move into a private studio quotation.</p><Link to={engagement ? `/designs/${engagement.slug || engagement.id}` : '/designs'}>Choose a reference to customise <ArrowRight /></Link></div>
      </article>
      <article className="lg-gift-card">
        <div className="lg-gift-copy"><Gift /><span className="ref-kicker">GIFTS & OCCASIONS</span><h2>Choose by the reason you are giving it.</h2><p>Anniversary, birthday, proposal, wedding, heirloom or simply something chosen for yourself.</p><div className="lg-occasion-links">{OCCASIONS.map(([label,url]) => <Link key={label} to={url}>{label}<ArrowRight /></Link>)}</div></div>
        <div className="lg-gift-media"><SmartImage src={pendant?.image || settings.heroPoster} alt={pendant?.title || 'Gemstone gift'} fallbackLabel="Gemstone gift" /></div>
      </article>
    </section>

    <section className="lg-blog-preview ref-shell" data-ref-reveal>
      <div className="lg-blog-head"><div><span className="ref-kicker">STORIES OF CRAFT & CHOICE</span><h2>Useful reading before a jewellery decision.</h2></div><Link to="/journal">View all journal articles <ArrowRight /></Link></div>
      <div className="lg-blog-cards">{latest.map((post) => <Link key={post.id} to={`/journal/${post.slug || post.id}`}><SmartImage src={post.image} alt={post.title} fallbackLabel="Journal image" /><small>{post.category || 'Journal'} · {post.readTime || '6 min'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><span>Read article <ArrowRight /></span></Link>)}</div>
    </section>
  </>;
}
