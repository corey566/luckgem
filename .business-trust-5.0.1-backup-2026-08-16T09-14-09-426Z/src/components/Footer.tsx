import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';

export default function Footer() {
  const { settings } = useContent();
  return <footer className="ref-footer" data-ref-reveal>
    <div className="ref-footer-media" style={{ backgroundImage: `linear-gradient(90deg, rgba(10,14,11,.82), rgba(10,14,11,.25)), url(${settings.heroPoster})` }}>
      <div className="ref-footer-content">
        <div className="ref-footer-mark"><img src="/assets/brand/luckgem-wordmark.webp" alt={settings.brandName} /></div>
        <p>{settings.footerText}</p>
        <a href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to begin a private jewellery enquiry.')} target="_blank" rel="noreferrer" className="ref-pill-button light"><MessageCircle size={15} /> Start a conversation</a>
      </div>
      <div className="ref-footer-links">
        <div><small>Explore</small><Link to="/designs">Jewellery</Link><Link to="/gemstones">Gemstones</Link><Link to="/create">Create</Link></div>
        <div><small>Discover</small><Link to="/learn">Learn</Link><Link to="/journal">Journal</Link><Link to="/journeys">Sri Lanka</Link></div>
        <div><small>Studio</small><Link to="/about">Our story</Link><Link to="/craft">Craft</Link><Link to="/aftercare">Aftercare</Link></div>
        <div><small>Connect</small><a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram size={13} /> Instagram</a><a href={`mailto:${settings.email}`}><ArrowUpRight size={13} /> Email</a><Link to="/contact">Contact</Link></div>
      </div>
      <div className="ref-footer-word" aria-hidden="true">luckgem</div>
    </div>
    <div className="ref-footer-bottom"><span>© {new Date().getFullYear()} {settings.brandName}</span><span>Sri Lanka · Private consultations</span><a href={settings.digitalPartnerUrl || 'https://afluma.com'} target="_blank" rel="noreferrer">Site built with digital partner · {settings.digitalPartnerName || 'Afluma.com'} <ArrowUpRight size={14} /></a></div>
  </footer>;
}
