import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Facebook, Instagram, MapPin, Menu, MessageCircle, Phone, Search, X } from 'lucide-react';
import QuickInquiry from './QuickInquiry';
import JewelleryFinder from './JewelleryFinder';
import AuroraAI, { type AuroraMemory } from './AuroraAI';
import AuroraVideoMark from './AuroraVideoMark';
import { useContent } from '../App';

type LinkTuple = [string, string];
type NavGroup = { title: string; links: LinkTuple[] };
type NavItem = { label: string; href: string; groups?: NavGroup[] };

export default function Header() {
  const { settings } = useContent();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderSeed, setFinderSeed] = useState<AuroraMemory>({});
  const [inquirySeed, setInquirySeed] = useState<AuroraMemory>({});
  const [auroraOpen, setAuroraOpen] = useState(false);
  const [openNav, setOpenNav] = useState('');

  const items = useMemo<NavItem[]>(() => {
    const list: NavItem[] = [];
    if (settings.features.products) list.push({
      label: 'Jewellery', href: '/designs', groups: [
        { title: 'Shop', links: [['All jewellery', '/designs'], ['Engagement rings', '/designs?category=Engagement%20Rings'], ['Gemstone rings', '/designs?category=Gemstone%20Rings'], ['One-of-one', '/designs?q=one-of-one']] },
        { title: 'Explore', links: [['Made to order', '/create#catalogue-led'], ['How customization works', '/create#workflow'], ['Occasions', '/occasions']] },
      ],
    });
    if (settings.features.gems) list.push({
      label: 'Gemstones', href: '/gemstones', groups: [
        { title: 'Stones', links: [['All gemstones', '/gemstones'], ['Ceylon sapphire', '/gemstones?q=sapphire'], ['Ruby', '/gemstones?q=ruby'], ['Spinel', '/gemstones?q=spinel']] },
        { title: 'Knowledge', links: [['4Cs + 3', '/learn#four-cs-plus-three'], ['Treatment & origin', '/learn#plus-three'], ['Build around a stone', '/create#stone-led']] },
      ],
    });
    list.push({
      label: 'Create', href: '/create', groups: [
        { title: 'Start', links: [['Customize a reference', '/create#catalogue-led'], ['Start with a gemstone', '/create#stone-led'], ['Bring your own idea', '/create#reference-led']] },
        { title: 'Studio', links: [['Quote workflow', '/create#workflow'], ['Craft & provenance', '/craft'], ['Aftercare', '/aftercare']] },
      ],
    });
    if (settings.features.learn !== false) list.push({
      label: 'Learn', href: '/learn', groups: [
        { title: 'Gem knowledge', links: [['The 4Cs + 3', '/learn#four-cs-plus-three'], ['Gemstone guides', '/learn#gemstones'], ['Laboratory reports', '/learn#laboratory-reports'], ['Certification knowledge', '/learn/certification'], ['Laboratory reports', '/learn#laboratory-reports'], ['Certification knowledge', '/learn/certification']] },
        { title: 'Jewellery', links: [['Settings & construction', '/learn#jewellery'], ['Metals & sizing', '/learn#jewellery'], ['Journal', '/journal']] },
      ],
    });
    list.push({
      label: 'Our world', href: settings.features.journeys ? '/journeys' : '/about', groups: [
        { title: 'Sri Lanka', links: [['Our story', '/about'], ...(settings.features.journeys ? [['Private gem journeys', '/journeys'] as LinkTuple] : []), ['Occasions', '/occasions'], ['Contact', '/contact']] },
      ],
    });
    return list;
  }, [settings.features]);

  useEffect(() => {
    setMobileOpen(false);
    setOpenNav('');
  }, [location.pathname, location.search]);

  useEffect(() => {
    const openFinder = (event: Event) => { setFinderSeed((event as CustomEvent<{ memory?: AuroraMemory }>).detail?.memory || {}); setFinderOpen(true); };
    const openAurora = () => setAuroraOpen(true);
    const openInquiry = (event: Event) => { setInquirySeed((event as CustomEvent<{ memory?: AuroraMemory }>).detail?.memory || {}); setInquiryOpen(true); };
    window.addEventListener('luckgem:open-finder', openFinder);
    window.addEventListener('luckgem:open-aurora', openAurora);
    window.addEventListener('luckgem:open-inquiry', openInquiry);
    return () => {
      window.removeEventListener('luckgem:open-finder', openFinder);
      window.removeEventListener('luckgem:open-aurora', openAurora);
      window.removeEventListener('luckgem:open-inquiry', openInquiry);
    };
  }, []);

  useEffect(() => {
    const modalOpen = mobileOpen || finderOpen || auroraOpen;
    if (!modalOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false); setFinderOpen(false); setAuroraOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen, finderOpen, auroraOpen]);

  return <>
    <header className="ref-header" aria-label="LuckGem navigation">
      <div className="ref-header-pill">
        <Link to="/" className="ref-brand" aria-label={`${settings.brandName} home`}>
          <img src="/assets/brand/luckgem-wordmark.webp" alt={`${settings.brandName} logo`} />
        </Link>

        <nav className="ref-desktop-nav" aria-label="Primary">
          {items.map((item) => (
            <div className="ref-nav-item" key={item.label} onMouseEnter={() => setOpenNav(item.label)} onMouseLeave={() => setOpenNav('')}>
              <NavLink className={({ isActive }) => isActive ? 'ref-nav-link active' : 'ref-nav-link'} to={item.href} onFocus={() => setOpenNav(item.label)}>
                {item.label}{item.groups && <ChevronDown size={14} strokeWidth={1.8} />}
              </NavLink>
              {item.groups && <div className={`ref-dropdown ${openNav === item.label ? 'open' : ''}`}>
                <div className={`ref-dropdown-grid ${item.groups.length === 1 ? 'single-group' : ''}`}>
                  {item.groups.map((group) => <div className="ref-dropdown-group" key={group.title}>
                    <small>{group.title}</small>
                    {group.links.map(([label, href]) => <Link key={href + label} to={href}>{label}<ArrowUpRight size={14} /></Link>)}
                  </div>)}
                  <Link className="ref-dropdown-feature" to="/create">
                    <span>PRIVATE STUDIO</span>
                    <strong>Change the stone, proportions or metal.</strong>
                    <small>Custom specifications move into a private quote.</small>
                    <ArrowUpRight size={18} />
                  </Link>
                </div>
              </div>}
            </div>
          ))}
        </nav>

        <div className="ref-header-actions">
          {settings.features.finder !== false && <button className="ref-header-tool" onClick={() => setFinderOpen(true)}><Search /> <span>Find jewellery</span></button>}
          {settings.features.aurora !== false && <button className="ref-header-tool aurora ref-aurora-trigger" onClick={() => setAuroraOpen(true)}><AuroraVideoMark size="xs" /><span>{settings.auroraName || 'Aurora'}</span></button>}
          <button className="ref-header-enquire" onClick={() => setInquiryOpen(true)}><MessageCircle /> <span>Enquire</span></button>
          <button className="ref-mobile-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
        </div>
      </div>
    </header>

    <aside className={`ref-mobile-menu ${mobileOpen ? 'open' : ''}`} aria-hidden={!mobileOpen}>
      <div className="ref-mobile-menu-top">
        <img src="/assets/brand/luckgem-wordmark.webp" alt={settings.brandName} />
        <button onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X /></button>
      </div>
      <div className="ref-mobile-menu-tools">
        {settings.features.finder !== false && <button onClick={() => { setMobileOpen(false); setFinderOpen(true); }}><Search /><span>Find jewellery</span><ArrowUpRight /></button>}
        {settings.features.aurora !== false && <button className="ref-mobile-aurora-tool" onClick={() => { setMobileOpen(false); setAuroraOpen(true); }}><AuroraVideoMark size="sm" /><span>{settings.auroraName || 'Aurora'}</span><ArrowUpRight /></button>}
      </div>
      <div className="ref-mobile-menu-links">
        {items.map((item, index) => <Link key={item.href} to={item.href}><small>{String(index + 1).padStart(2, '0')}</small><span>{item.label}</span><ArrowUpRight /></Link>)}
        <Link to="/contact"><small>{String(items.length + 1).padStart(2, '0')}</small><span>Contact</span><ArrowUpRight /></Link>
      </div>
      <div className="ref-mobile-menu-foot">
        <p>{settings.tagline}</p>
        <div className="ref-mobile-business-links">
          <a href={`tel:${(settings.phone || settings.whatsappNumber).replace(/[^+\d]/g, '')}`}><Phone /> Call</a>
          <a href={settings.googleMapsUrl || '/contact'} target={settings.googleMapsUrl ? '_blank' : undefined} rel="noreferrer"><MapPin /> Visit</a>
          <a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>
          {settings.facebook && <a href={settings.facebook} target="_blank" rel="noreferrer"><Facebook /> Facebook</a>}
        </div>
        <button onClick={() => { setMobileOpen(false); setInquiryOpen(true); }}>Start a private enquiry <ArrowUpRight /></button>
      </div>
    </aside>

    <JewelleryFinder open={finderOpen} onClose={() => setFinderOpen(false)} initial={finderSeed} />
    <AuroraAI open={auroraOpen} onClose={() => setAuroraOpen(false)} />
    <QuickInquiry open={inquiryOpen} onClose={() => setInquiryOpen(false)} subject={Object.values(inquirySeed).some(Boolean) ? 'Aurora-assisted private enquiry' : 'Private consultation'} initialBudget={inquirySeed.budget || ''} initialNote={inquirySeed.notes || ''} configuration={Object.fromEntries(Object.entries({ Occasion: inquirySeed.occasion, Recipient: inquirySeed.recipient, Jewellery: inquirySeed.jewelleryType, Gemstone: inquirySeed.gemstone, Colour: inquirySeed.colour, Style: inquirySeed.style, Metal: inquirySeed.metal, Shape: inquirySeed.shape, Origin: inquirySeed.origin, Treatment: inquirySeed.treatment, Timeline: inquirySeed.timeline, 'Ring size': inquirySeed.ringSize }).filter(([, value]) => Boolean(value))) as Record<string, string>} />
  </>;
}
