import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';

const FOOTER_IMAGE = 'https://images.pexels.com/photos/6263066/pexels-photo-6263066.jpeg?auto=compress&cs=tinysrgb&w=1800';

export default function Footer() {
  const { settings } = useContent();
  return (
    <footer className="site-footer">
      <section className="footer-visual">
        <img src={FOOTER_IMAGE} alt="Jeweller shaping a ring at the workbench" loading="lazy" />
        <div className="footer-visual-overlay" />
        <div className="footer-visual-copy">
          <span className="eyebrow">Private consultation · Sri Lanka</span>
          <h2>{settings.footerHeadline}</h2>
          <p>{settings.footerText}</p>
          <a className="button button-light" href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to begin a private jewellery enquiry.')} target="_blank" rel="noreferrer">
            <MessageCircle size={17} /> Start on WhatsApp
          </a>
        </div>
      </section>

      <div className="footer-grid">
        <div className="footer-brand">
          <img src="/assets/logo-dark-cropped.png" alt={settings.brandName} />
          <p>Natural gemstone guidance, made-to-order jewellery and private gem journeys across Sri Lanka.</p>
        </div>
        <div><h3>Discover</h3>{settings.features.products && <Link to="/designs">Jewellery</Link>}{settings.features.gems && <Link to="/gemstones">Gemstones</Link>}{settings.features.journeys && <Link to="/journeys">Gem journeys</Link>}</div>
        <div><h3>Studio</h3><Link to="/about">Our story</Link><Link to="/craft">Craft & provenance</Link><Link to="/aftercare">Aftercare</Link>{settings.features.journal && <Link to="/journal">Journal</Link>}<Link to="/contact">Contact</Link></div>
        <div><h3>Connect</h3><a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram size={15} /> Instagram</a><a href={`mailto:${settings.email}`}><ArrowUpRight size={15} /> {settings.email}</a><p>{settings.address}</p></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.brandName}</span><span>Private consultations · Made to order</span><Link to="/admin">Content studio</Link></div>
    </footer>
  );
}
