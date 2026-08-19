import { ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, MessageCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useContent } from '../App';
import CertificationLogo, { SUPPLEMENTAL_CERTIFICATION_MARKS } from '../components/CertificationLogo';

export default function CertificationTopicDetail() {
  const { id } = useParams();
  const { certificationTopics, certifications } = useContent();
  const topic = certificationTopics.find((entry) => entry.id === id || entry.slug === id);

  if (!topic) return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">CERTIFICATION KNOWLEDGE</span><h1>That guide is not published.</h1></div><div className="ref-page-hero-side"><Link className="ref-pill-button dark" to="/learn/certification"><ArrowLeft /> Back to certification knowledge</Link></div></section></main>;

  const linkedLabs = certifications.filter((lab) => topic.labIds?.includes(lab.id));
  const supplemental = SUPPLEMENTAL_CERTIFICATION_MARKS.filter((mark) => topic.slug?.includes(mark.id) || topic.title.toLowerCase().includes(mark.shortName.toLowerCase()));
  const related = certificationTopics.filter((entry) => entry.published !== false && entry.id !== topic.id && entry.category === topic.category).slice(0, 3);

  return <main className="ref-page ref-cert-topic-detail">
    <section className="ref-shell ref-page-hero ref-cert-topic-hero">
      <div>
        <span className="ref-kicker">{topic.eyebrow || topic.category}</span>
        <h1>{topic.title}</h1>
      </div>
      <div className="ref-page-hero-side">
        <p>{topic.summary}</p>
        <Link className="ref-text-link" to="/learn/certification"><ArrowLeft /> All certification topics</Link>
      </div>
    </section>

    <section className="ref-shell ref-cert-topic-layout">
      <article className="ref-cert-topic-article">
        {topic.body?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <div className="ref-cert-topic-keypoints"><small>KEEP VISIBLE</small>{topic.keyPoints?.map((point, index) => <div key={point}><span>{String(index + 1).padStart(2, '0')}</span><strong>{point}</strong></div>)}</div>
      </article>

      <aside className="ref-cert-topic-aside">
        <div className="ref-cert-topic-action-card"><small>LUCKGEM NEXT STEP</small><h2>{topic.relatedLabel || 'Continue exploring'}</h2><Link className="ref-pill-button dark" to={topic.relatedPath || '/learn'}>{topic.relatedLabel || 'Continue'} <ArrowRight /></Link></div>

        {linkedLabs.map((lab) => <div className="ref-cert-topic-lab-card" key={lab.id}>
          <CertificationLogo lab={lab} />
          <small>INDEPENDENT LABORATORY</small>
          <strong>{lab.name}</strong>
          <p>{lab.description}</p>
          <div>{lab.verifyUrl && <a href={lab.verifyUrl} target="_blank" rel="noreferrer"><BadgeCheck /> Verify report <ArrowUpRight /></a>}{lab.website && <a href={lab.website} target="_blank" rel="noreferrer">Official site <ArrowUpRight /></a>}</div>
        </div>)}

        {supplemental.map((mark) => <div className={`ref-cert-topic-lab-card supplemental ${mark.tone || ''}`} key={mark.id}>
          <div className="ref-cert-detail-supp-logo"><img src={mark.image} alt={`${mark.name} logo`} /></div>
          <small>REFERENCE MARK</small><strong>{mark.name}</strong><p>{mark.note}</p>{mark.website && <a href={mark.website} target="_blank" rel="noreferrer">Official site <ArrowUpRight /></a>}
        </div>)}
      </aside>
    </section>

    <section className="ref-dark ref-cert-topic-handoff">
      <div className="ref-shell">
        <div><span className="ref-kicker light">NEED HELP WITH A REAL REPORT?</span><h2>Send the stone, report number or jewellery reference to the studio.</h2></div>
        <button className="ref-pill-button light" onClick={() => window.dispatchEvent(new CustomEvent('luckgem:open-inquiry'))}><MessageCircle /> Start a private enquiry</button>
      </div>
    </section>

    {related.length > 0 && <section className="ref-shell ref-cert-related"><div className="ref-spec-head"><span className="ref-kicker">RELATED READING</span><h2>Keep going without losing the thread.</h2></div><div className="ref-cert-related-grid">{related.map((entry) => <Link key={entry.id} to={`/learn/certification/${entry.slug || entry.id}`}><small>{entry.category}</small><strong>{entry.title}</strong><ArrowRight /></Link>)}</div></section>}
  </main>;
}
