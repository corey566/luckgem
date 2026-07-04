import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Filter, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';

export default function Products() {
  const { products } = useContent();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [inquiry, setInquiry] = useState<string | null>(null);
  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];
  const visible = useMemo(() => products.filter((product) => (category === 'All' || product.category === category) && `${product.title} ${product.gemstone} ${product.setting} ${product.shape}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>(a.sortOrder||99)-(b.sortOrder||99)), [products, category, query]);

  return <main className="page-shell">
    <section className="page-hero page-hero-products"><div><span className="eyebrow">Bespoke design directions</span><h1>Not fixed products.<br/><em>Starting points.</em></h1><p>Every setting is adjusted around the exact gemstone, wearer and intended use. Prices are discussed privately after the stone and production brief are defined.</p></div><div className="page-hero-stat"><strong>{products.length}</strong><span>editable design directions</span></div></section>
    <section className="catalogue-toolbar"><div className="category-pills">{categories.map((item)=><button className={category===item?'active':''} onClick={()=>setCategory(item)} key={item}>{item}</button>)}</div><label className="search-box"><Filter size={17}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search stone, style or setting"/></label></section>
    <section className="catalogue-grid">{visible.map((product,index)=><article className="catalogue-card" key={product.id}><Link to={`/designs/${product.id}`} className="catalogue-media"><img src={product.image} alt={product.title}/><span>{product.label}</span><small>{String(index+1).padStart(2,'0')}</small></Link><div className="catalogue-copy"><span>{product.category}</span><h2>{product.title}</h2><p>{product.gemstone}<br/>{product.carat}</p><div><Link to={`/designs/${product.id}`}>View specification <ArrowRight size={16}/></Link><button onClick={()=>setInquiry(product.title)}><MessageCircle size={16}/> Enquire</button></div></div></article>)}{!visible.length&&<div className="empty-state"><h2>No design matches those filters.</h2><button onClick={()=>{setCategory('All');setQuery('')}}>Reset filters</button></div>}</section>
    <QuickInquiry open={Boolean(inquiry)} onClose={()=>setInquiry(null)} subject={inquiry||''}/>
  </main>;
}
