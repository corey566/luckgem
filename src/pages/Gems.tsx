import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useContent } from '../App';

export default function Gems(){
  const {gems}=useContent();
  const [query,setQuery]=useState('');
  const [treatment,setTreatment]=useState('All');
  const treatments=['All',...Array.from(new Set(gems.map(g=>g.treatment)))];
  const visible=useMemo(()=>gems.filter(g=>(treatment==='All'||g.treatment===treatment)&&`${g.name} ${g.variety} ${g.colour} ${g.shape}`.toLowerCase().includes(query.toLowerCase())),[gems,query,treatment]);
  return <main className="page-shell"><section className="page-hero gemstone-page-hero"><div><span className="eyebrow">Gemstone sourcing profiles</span><h1>Choose with<br/><em>more than colour.</em></h1><p>Each profile records the information needed for a sourcing brief: species, variety, carat direction, dimensions, cut, treatment, certificate expectations and setting considerations.</p></div><img src="https://images.pexels.com/photos/36536884/pexels-photo-36536884.jpeg?auto=compress&cs=tinysrgb&w=1800" alt="Gemstones on dark fabric"/></section><section className="catalogue-toolbar"><div className="category-pills">{treatments.map(item=><button className={treatment===item?'active':''} onClick={()=>setTreatment(item)} key={item}>{item}</button>)}</div><label className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search colour, variety or shape"/></label></section><section className="gem-catalogue">{visible.map((gem,index)=><Link to={`/gemstones/${gem.id}`} className="gem-card" key={gem.id}><img src={gem.image} alt={gem.name}/><div><span>{String(index+1).padStart(2,'0')} · {gem.availability}</span><h2>{gem.name}</h2><p>{gem.caratRange||`${gem.carat} ct`} · {gem.shape}<br/>{gem.treatment}</p><b>View sourcing profile <ArrowRight/></b></div></Link>)}</section></main>;
}
