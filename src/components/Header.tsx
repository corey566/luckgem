import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, MessageCircle, X } from 'lucide-react';
import QuickInquiry from './QuickInquiry';
import { useContent } from '../App';

export default function Header() {
  const { settings } = useContent();
  const [menuOpen, setMenuOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const links = [
    settings.features.products ? ['Jewellery', '/designs'] : null,
    settings.features.gems ? ['Gemstones', '/gemstones'] : null,
    settings.features.journeys ? ['Gem journeys', '/journeys'] : null,
    ['Our story', '/about'],
    settings.features.journal ? ['Journal', '/journal'] : null,
  ].filter(Boolean) as [string, string][];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', close);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', close);
    };
  }, [menuOpen]);

  return (
    <>
      {settings.announcement && <div className="announcement">{settings.announcement}</div>}
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <Link to="/" className="brand" aria-label={`${settings.brandName} home`}>
          <span className="brand-logo-wrap">
            <img
              className="brand-logo"
              src={scrolled ? '/assets/logo-light-cropped.png' : '/assets/logo-dark-cropped.png'}
              alt={settings.brandName}
            />
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href]) => (
            <NavLink key={href} to={href}>{label}</NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <button className="header-cta" onClick={() => setInquiryOpen(true)}>
            <MessageCircle size={16} /> Enquire
          </button>
          <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu />
          </button>
        </div>
      </header>

      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button>
        <img className="mobile-menu-logo" src="/assets/logo-dark-cropped.png" alt={settings.brandName} />
        <nav>
          {links.map(([label, href], index) => (
            <NavLink key={href} to={href} onClick={() => setMenuOpen(false)}>
              <small>{String(index + 1).padStart(2, '0')}</small>{label}
            </NavLink>
          ))}
          <NavLink to="/contact" onClick={() => setMenuOpen(false)}>
            <small>{String(links.length + 1).padStart(2, '0')}</small>Contact
          </NavLink>
        </nav>
        <button className="button button-light" onClick={() => { setMenuOpen(false); setInquiryOpen(true); }}>
          Start a private enquiry
        </button>
      </div>
      <QuickInquiry open={inquiryOpen} onClose={() => setInquiryOpen(false)} />
    </>
  );
}
