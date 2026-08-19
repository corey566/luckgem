import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useContent } from '../App';
import SmartImage from '../components/SmartImage';

function price(value: number | undefined, currency = 'USD') {
  if (!value) return 'Price on request';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value); }
  catch { return `${currency} ${value.toLocaleString()}`; }
}

export default function Gems() {
  const { gems } = useContent();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const varieties = ['All', ...Array.from(new Set(gems.map((item) => item.variety).filter(Boolean)))];
  const [variety, setVariety] = useState('All');
  const visible = useMemo(() => gems.filter((gem) => {
    const text = `${gem.name} ${gem.species} ${gem.variety} ${gem.colour} ${gem.origin} ${gem.shape} ${gem.certificate}`.toLowerCase();
    return (variety === 'All' || gem.variety === variety) && text.includes(query.toLowerCase());
  }), [gems, query, variety]);

  function search(next: string) {
    setQuery(next);
    const nextParams = new URLSearchParams(params);
    if (next) nextParams.set('q', next); else nextParams.delete('q');
    setParams(nextParams, { replace: true });
  }

  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">GEMSTONES / STONE PROFILES</span><h1>Choose the stone before the setting.</h1></div><p>Colour, dimensions, treatment, origin wording and laboratory information stay beside each gemstone so the jewellery can be designed around an actual object—not a generic dropdown choice.</p></section>
    <section className="ref-shell ref-toolbar" data-ref-reveal><div className="ref-filter-scroll">{varieties.map((item) => <button key={item} className={variety === item ? 'active' : ''} onClick={() => setVariety(item)}>{item}</button>)}</div><label className="ref-search"><Search size={13} /><input value={query} onChange={(e) => search(e.target.value)} placeholder="Search colour, origin or certificate" /></label></section>
    <section className="ref-shell ref-catalogue" data-ref-reveal>{visible.map((gem) => <Link className="ref-card" to={`/gemstones/${gem.slug || gem.id}`} key={gem.id}><div className="ref-card-media"><SmartImage src={gem.image} alt={gem.name} loading="lazy" fallbackLabel="Gemstone image unavailable" /><span className="ref-card-badge">{gem.availability || gem.productStatus || 'Stone profile'}</span></div><div className="ref-card-copy"><small>{gem.variety} · {gem.origin}</small><h2>{gem.name}</h2><p>{gem.carat} ct · {gem.shape}<br />{gem.colour}</p><div className="ref-card-meta"><strong>{price(Number(gem.price || 0), gem.currency || 'USD')}</strong><span>{gem.sku || gem.id}</span></div></div></Link>)}</section>
  </main>;
}
