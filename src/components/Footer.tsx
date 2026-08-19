import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';
import { CertificationFooterStrip } from './CertificationSection';

export default function Footer() {
  const { settings } = useContent();
  const phoneHref = (settings.phone || settings.whatsappNumber).replace(/[^+\d]/g, '');
  return <footer className="ref-footer" data-ref-reveal>
    <div className="ref-footer-media" style={{ backgroundImage: `linear-gradient(90deg, rgba(10,14,11,.84), rgba(10,14,11,.28)), url(${settings.heroPoster})` }}>
      <div className="ref-footer-content">
        <div className="ref-footer-mark"><img src="/assets/brand/luckgem-wordmark.webp" alt={settings.brandName} /></div>
        <p>{settings.footerText}</p>
        <a href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to begin a private jewellery enquiry.')} target="_blank" rel="noreferrer" className="ref-pill-button light"><MessageCircle size={15} /> Start a conversation</a>
      </div>
      <div className="ref-footer-links">
        <div><small>Jewellery</small><Link to="/designs?q=ring">Rings</Link><Link to="/designs?q=pendant">Pendants</Link><Link to="/designs?q=earring">Earrings</Link><Link to="/designs?q=wedding">Wedding</Link></div>
        <div><small>Discover</small><Link to="/gemstones">Gemstones</Link><Link to="/learn">Learn</Link><Link to="/journal">Journal</Link><Link to="/learn/certification">Reports & certification</Link></div>
        <div><small>Services</small><Link to="/create">Custom jewellery</Link><Link to="/occasions">Gifts & occasions</Link><Link to="/aftercare">Aftercare</Link><Link to="/contact">Private consultation</Link></div>
        <div><small>Visit</small><a href={settings.googleMapsUrl || '/contact'} target={settings.googleMapsUrl ? '_blank' : undefined} rel="noreferrer"><MapPin size={13} /> Hikkaduwa</a><a href={`tel:${phoneHref}`}><Phone size={13} /> {settings.phone || '+94 77 845 5936'}</a><Link to="/journeys">Sri Lanka</Link></div>
        <div><small>Connect</small><a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram size={13} /> Instagram</a>{settings.facebook && <a href={settings.facebook} target="_blank" rel="noreferrer"><Facebook size={13} /> Facebook</a>}{settings.email && !settings.email.endsWith('.example') && <a href={`mailto:${settings.email}`}><ArrowUpRight size={13} /> Email</a>}</div>
      </div>
      <CertificationFooterStrip />
      <div className="ref-footer-word" aria-hidden="true">luckgem</div>
    </div>
    <div className="ref-footer-bottom"><span>© {new Date().getFullYear()} {settings.brandName}</span><span>{settings.address}</span><a href={settings.digitalPartnerUrl || 'https://afluma.com'} target="_blank" rel="noreferrer">Site built with digital partner · {settings.digitalPartnerName || 'Afluma.com'} <ArrowUpRight size={14} /></a></div>
  </footer>;
}
