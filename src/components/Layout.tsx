import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';
import { Gem, Map, MessageCircle } from 'lucide-react';

export default function Layout() {
  const { settings } = useContent();
  return <><Header /><Outlet /><Footer /><nav className="mobile-actionbar" aria-label="Quick actions">{settings.features.journeys && <a href="/journeys"><Map />Journey</a>}{settings.features.products && <a href="/designs"><Gem />Bespoke</a>}<a href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to make an enquiry.')} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></nav></>;
}
