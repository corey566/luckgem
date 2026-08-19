import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import { useContent } from '../App';
import type { Product } from '../types';
import SmartImage from '../components/SmartImage';

function money(product: Product) {
  const value = Number(product.price || 0);
  if (!value) return 'Price on request';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: product.currency || 'USD', maximumFractionDigits: 0 }).format(value); }
  catch { return `${product.currency || 'USD'} ${value.toLocaleString()}`; }
}

function statusLabel(status = '') {
  return ({ available: 'Available now', 'low-stock': 'Low stock', 'one-of-one': 'One of one', 'made-to-order': 'Made to order', reserved: 'Reserved', sold: 'Sold' } as Record<string, string>)[status] || status || 'Made to order';
}

export default function Products() {
  const { products } = useContent();
  const [params, setParams] = useSearchParams();
  const [category, setCategory] = useState(params.get('category') || 'All');
  const [query, setQuery] = useState(params.get('q') || '');
  const categories = ['All', ...Array.from(new Set(products.map((item) => item.category).filter(Boolean)))];

  useEffect(() => { setCategory(params.get('category') || 'All'); setQuery(params.get('q') || ''); }, [params]);

  const visible = useMemo(() => products.filter((product) => {
    const categoryMatch = category === 'All' || product.category === category;
    const text = `${product.title} ${product.gemstone} ${product.setting} ${product.shape} ${product.productStatus}`.toLowerCase();
    return categoryMatch && text.includes(query.toLowerCase());
  }).sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99)), [products, category, query]);

  function chooseCategory(next: string) {
    const nextParams = new URLSearchParams(params);
    if (next === 'All') nextParams.delete('category'); else nextParams.set('category', next);
    setParams(nextParams);
  }

  function search(next: string) {
    const nextParams = new URLSearchParams(params);
    if (next) nextParams.set('q', next); else nextParams.delete('q');
    setParams(nextParams, { replace: true });
  }

  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal>
      <div><span className="ref-kicker">JEWELLERY / FINISHED REFERENCES</span><h1>Choose the piece.<br />Then choose what changes.</h1></div>
      <p>The catalogue shows a clear starting specification. Keep it as published, or open a piece and change the gemstone, stone size, metal, setting, band or personal details.</p>
    </section>

    <section className="ref-shell ref-toolbar" data-ref-reveal>
      <div className="ref-filter-scroll"><Filter size={14} />{categories.map((item) => <button className={category === item ? 'active' : ''} key={item} onClick={() => chooseCategory(item)}>{item}</button>)}</div>
      <label className="ref-search"><Search size={13} /><input value={query} onChange={(event) => search(event.target.value)} placeholder="Search stone, style or setting" /></label>
    </section>

    <section className="ref-shell ref-catalogue" data-ref-reveal>
      {visible.map((product) => <Link className="ref-card" to={`/designs/${product.slug || product.id}`} key={product.id}>
        <div className="ref-card-media"><SmartImage src={product.image} alt={product.title} loading="lazy" fallbackLabel="Jewellery image unavailable" /><span className="ref-card-badge">{statusLabel(product.productStatus)}</span></div>
        <div className="ref-card-copy"><small>{product.category}</small><h2>{product.title}</h2><p>{product.gemstone}<br />{product.shape} · {product.carat}</p><div className="ref-card-meta"><strong>{money(product)}</strong><span>{product.sku || product.id}</span></div></div>
      </Link>)}
      {!visible.length && <div className="ref-card-copy"><h2>No matching pieces.</h2><p>Reset the filters or start with a custom brief.</p></div>}
    </section>
  </main>;
}
