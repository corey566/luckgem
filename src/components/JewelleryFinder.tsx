import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Gem, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../App';
import type { Product } from '../types';
import SmartImage from './SmartImage';

type FinderSeed = { occasion?: string; jewelleryType?: string; gemstone?: string; budget?: string; colour?: string; style?: string; metal?: string; shape?: string };
type Props = { open: boolean; onClose: () => void; initial?: FinderSeed };

type FinderState = {
  occasion: string;
  type: string;
  gemstone: string;
  budget: string;
};

const OCCASIONS = ['Any occasion', 'Engagement', 'Wedding', 'Anniversary', 'Gift', 'Heirloom', 'For myself'];
const TYPES = ['Any jewellery', 'Ring', 'Earrings', 'Necklace / pendant', 'Bracelet'];
const BUDGETS = ['Any budget', 'Under 1,500', '1,500–3,000', '3,000–5,000', '5,000+'];

function searchable(product: Product) {
  return [product.title, product.category, product.label, product.gemstone, product.description, product.longDescription, product.shape, product.setting, product.metal]
    .filter(Boolean).join(' ').toLowerCase();
}

function typeMatch(product: Product, type: string) {
  if (type === 'Any jewellery') return true;
  const text = `${product.category} ${product.title}`.toLowerCase();
  if (type === 'Ring') return text.includes('ring') || text.includes('band');
  if (type === 'Earrings') return text.includes('earring');
  if (type === 'Necklace / pendant') return text.includes('necklace') || text.includes('pendant');
  if (type === 'Bracelet') return text.includes('bracelet') || text.includes('bangle');
  return true;
}

function budgetMatch(product: Product, budget: string) {
  const price = Number(product.price || 0);
  if (budget === 'Any budget' || !price) return true;
  if (budget === 'Under 1,500') return price < 1500;
  if (budget === '1,500–3,000') return price >= 1500 && price <= 3000;
  if (budget === '3,000–5,000') return price > 3000 && price <= 5000;
  if (budget === '5,000+') return price > 5000;
  return true;
}

export default function JewelleryFinder({ open, onClose, initial = {} }: Props) {
  const { products } = useContent();
  const [filters, setFilters] = useState<FinderState>({ occasion: OCCASIONS[0], type: TYPES[0], gemstone: 'Any gemstone', budget: BUDGETS[0] });
  const [query, setQuery] = useState('');

  const gemstones = useMemo(() => ['Any gemstone', ...Array.from(new Set(products.map((product) => product.gemstone).filter(Boolean))).slice(0, 16)], [products]);

  useEffect(() => {
    if (!open || !initial) return;
    const occasionText = String(initial.occasion || '').toLowerCase();
    const typeText = String(initial.jewelleryType || '').toLowerCase();
    const budgetText = String(initial.budget || '');
    const occasion = OCCASIONS.find((value) => occasionText && value.toLowerCase().includes(occasionText)) || (/(proposal|engagement)/.test(occasionText) ? 'Engagement' : /(wedding|marriage)/.test(occasionText) ? 'Wedding' : 'Any occasion');
    const type = /earring|stud|hoop/.test(typeText) ? 'Earrings' : /pendant|necklace/.test(typeText) ? 'Necklace / pendant' : /bracelet|bangle/.test(typeText) ? 'Bracelet' : /ring|band/.test(typeText) ? 'Ring' : 'Any jewellery';
    const numericBudget = Number((budgetText.match(/[0-9][0-9,]*/) || ['0'])[0].replace(/,/g, ''));
    const budget = numericBudget ? (numericBudget < 1500 ? 'Under 1,500' : numericBudget <= 3000 ? '1,500–3,000' : numericBudget <= 5000 ? '3,000–5,000' : '5,000+') : 'Any budget';
    const gem = initial.gemstone ? gemstones.find((value) => value.toLowerCase().includes(String(initial.gemstone).toLowerCase())) || 'Any gemstone' : 'Any gemstone';
    setFilters({ occasion, type, gemstone: gem, budget });
    setQuery([initial.colour, initial.style, initial.metal, initial.shape].filter(Boolean).join(' '));
  }, [open, initial, gemstones]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .map((product) => {
        const text = searchable(product);
        let score = product.featured ? 2 : 0;
        if (q) {
          const words = q.split(/\s+/).filter((word) => word.length > 2);
          score += words.reduce((total, word) => total + (text.includes(word) ? 4 : 0), 0);
          if (!words.some((word) => text.includes(word))) score -= 8;
        }
        if (filters.occasion !== 'Any occasion') {
          const occasion = filters.occasion.toLowerCase();
          if (text.includes(occasion)) score += 5;
          else if (occasion === 'engagement' && text.includes('ring')) score += 3;
          else if (occasion === 'wedding' && (text.includes('ring') || text.includes('band'))) score += 3;
          else if (occasion === 'heirloom' && (text.includes('heirloom') || text.includes('redesign'))) score += 3;
        }
        if (!typeMatch(product, filters.type)) score -= 12;
        if (filters.gemstone !== 'Any gemstone') {
          if (product.gemstone.toLowerCase().includes(filters.gemstone.toLowerCase())) score += 7;
          else score -= 12;
        }
        if (!budgetMatch(product, filters.budget)) score -= 10;
        return { product, score };
      })
      .filter(({ score }) => score > -6)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(({ product }) => product);
  }, [products, query, filters]);

  if (!open) return null;

  return <div className="ref-tool-overlay" role="dialog" aria-modal="true" aria-label="Find jewellery">
    <button className="ref-tool-backdrop" onClick={onClose} aria-label="Close finder" />
    <section className="ref-finder-panel">
      <header className="ref-tool-head">
        <div><span>JEWELLERY FINDER</span><h2>Find a useful starting point.</h2></div>
        <button onClick={onClose} aria-label="Close finder"><X /></button>
      </header>

      <div className="ref-finder-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try “oval blue sapphire ring”" /></div>

      <div className="ref-finder-filters">
        <label><span>Occasion</span><select value={filters.occasion} onChange={(event) => setFilters({ ...filters, occasion: event.target.value })}>{OCCASIONS.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label><span>Jewellery</span><select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>{TYPES.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label><span>Gemstone</span><select value={filters.gemstone} onChange={(event) => setFilters({ ...filters, gemstone: event.target.value })}>{gemstones.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label><span>Budget</span><select value={filters.budget} onChange={(event) => setFilters({ ...filters, budget: event.target.value })}>{BUDGETS.map((value) => <option key={value}>{value}</option>)}</select></label>
      </div>

      <div className="ref-finder-result-head"><div><SlidersHorizontal /><span>{results.length} useful matches</span></div><small>Prices shown apply only to the published specification.</small></div>
      <div className="ref-finder-results">
        {results.length ? results.map((product) => <Link to={`/designs/${product.slug || product.id}`} onClick={onClose} className="ref-finder-result" key={product.id}>
          <SmartImage src={product.image} alt={product.title} fallbackLabel="Jewellery image unavailable" />
          <div><small>{product.category}</small><strong>{product.title}</strong><span>{product.gemstone} · {product.shape}</span></div>
          <ArrowRight />
        </Link>) : <div className="ref-finder-empty"><Gem /><strong>No exact match yet.</strong><p>Try a broader filter or ask Aurora AI to help translate what you have in mind.</p></div>}
      </div>
    </section>
  </div>;
}

