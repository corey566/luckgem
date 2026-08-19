import { useMemo, useState } from 'react';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../App';
import CertificationSection from '../components/CertificationSection';

const categoryOrder = ['All', 'Report basics', 'Treatment', 'Origin', '4Cs + 3', 'Laboratories', 'Buyer workflow'];

export default function CertificationHub() {
  const { certificationTopics } = useContent();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(18);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return certificationTopics
      .filter((topic) => topic.published !== false)
      .filter((topic) => category === 'All' || topic.category === category)
      .filter((topic) => !q || [topic.title, topic.summary, topic.category, ...(topic.keyPoints || [])].join(' ').toLowerCase().includes(q))
      .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  }, [certificationTopics, category, query]);

  return <main className="ref-page ref-cert-hub">
    <section className="ref-shell ref-page-hero ref-cert-hub-hero">
      <div>
        <span className="ref-kicker">CERTIFICATION KNOWLEDGE</span>
        <h1>Reports should make a stone clearer, not more confusing.</h1>
      </div>
      <div className="ref-page-hero-side">
        <p>Fifty practical topics covering report verification, treatment, origin, the 4Cs + 3, laboratory references and LuckGem's documentation workflow.</p>
        <Link className="ref-pill-button dark" to="/gemstones">Browse documented gemstones <ArrowRight /></Link>
      </div>
    </section>

    <section className="ref-shell ref-cert-hub-tools" aria-label="Certification knowledge filters">
      <div className="ref-cert-category-scroll">
        {categoryOrder.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => { setCategory(item); setLimit(18); }}>{item}</button>)}
      </div>
      <label className="ref-cert-search"><Search /><input value={query} onChange={(event) => { setQuery(event.target.value); setLimit(50); }} placeholder="Search reports, treatment, origin or a laboratory" /></label>
    </section>

    <section className="ref-shell ref-cert-topic-grid">
      {visible.slice(0, limit).map((topic, index) => <Link className="ref-cert-topic-card" to={`/learn/certification/${topic.slug || topic.id}`} key={topic.id}>
        <div className="ref-cert-topic-card-head"><small>{String(topic.sortOrder || index + 1).padStart(2, '0')}</small><span>{topic.category}</span></div>
        <h2>{topic.title}</h2>
        <p>{topic.summary}</p>
        <div className="ref-cert-topic-points">{topic.keyPoints?.slice(0, 2).map((point) => <span key={point}><ShieldCheck />{point}</span>)}</div>
        <strong>Read guide <ArrowRight /></strong>
      </Link>)}
    </section>

    {visible.length > limit && <div className="ref-shell ref-cert-show-more"><button className="ref-pill-button dark" onClick={() => setLimit((current) => Math.min(current + 18, 50))}>Show more topics <ArrowRight /></button></div>}

    {!visible.length && <section className="ref-shell ref-cert-empty"><h2>No matching certification topic.</h2><p>Try a broader phrase such as report, heat, origin, GIA, GGTL or verification.</p></section>}

    <CertificationSection compact />
  </main>;
}
