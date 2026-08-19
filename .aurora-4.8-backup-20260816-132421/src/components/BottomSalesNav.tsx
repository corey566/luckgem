import { Link, useLocation } from 'react-router-dom';
import { Gem, MessageCircle, Search, Sparkles } from 'lucide-react';
import { useContent } from '../App';

export default function BottomSalesNav() {
  const { settings } = useContent();
  const location = useLocation();
  const onShop = location.pathname.startsWith('/designs');

  return <nav className="ref-bottom-sales-nav" aria-label="Quick sales navigation">
    <Link className={onShop ? 'active' : ''} to="/designs"><Gem /><span>Shop</span></Link>
    {settings.features.finder !== false && <button onClick={() => window.dispatchEvent(new CustomEvent('luckgem:open-finder'))}><Search /><span>Find</span></button>}
    {settings.features.aurora !== false && <button className="aurora" onClick={() => window.dispatchEvent(new CustomEvent('luckgem:open-aurora'))}><Sparkles /><span>Aurora</span></button>}
    <button onClick={() => window.dispatchEvent(new CustomEvent('luckgem:open-inquiry'))}><MessageCircle /><span>Enquire</span></button>
  </nav>;
}
