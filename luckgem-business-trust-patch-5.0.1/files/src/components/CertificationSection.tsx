import { ArrowUpRight, BadgeCheck, ExternalLink, Film, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useContent } from '../App';
import type { CertificationLab } from '../types';
import SmartImage from './SmartImage';

function LabCard({ lab, featured = false }: { lab: CertificationLab; featured?: boolean }) {
  return <article className={`ref-lab-card ${featured ? 'featured' : ''}`}>
    {lab.image && <div className="ref-lab-card-media"><SmartImage src={lab.image} alt={`${lab.name} laboratory`} fallbackLabel="Laboratory image unavailable" /></div>}
    <div className="ref-lab-card-body">
      <div className="ref-lab-mark" aria-hidden="true">{lab.mark}</div>
      <small>{lab.scope}</small>
      <h3>{lab.name}</h3>
      <p>{lab.description}</p>
      <div className="ref-lab-meta">
        {lab.city && <span><MapPin /> {lab.city}</span>}
        {lab.phone && <a href={`tel:${lab.phone.replace(/[^+\d]/g, '')}`}><Phone /> {lab.phone}</a>}
      </div>
      <div className="ref-lab-actions">
        <a href={lab.website} target="_blank" rel="noreferrer">Official site <ArrowUpRight /></a>
        {lab.verifyUrl && <a href={lab.verifyUrl} target="_blank" rel="noreferrer">Verify report <BadgeCheck /></a>}
        {lab.videoUrl && <a href={lab.videoUrl} target="_blank" rel="noreferrer">Official video <Film /></a>}
      </div>
      {lab.note && <em>{lab.note}</em>}
    </div>
  </article>;
}

export default function CertificationSection({ compact = false }: { compact?: boolean }) {
  const { certifications } = useContent();
  const local = certifications.filter((lab) => /Sri Lanka/i.test(lab.scope));
  const international = certifications.filter((lab) => !/Sri Lanka/i.test(lab.scope));
  if (!certifications.length) return null;

  return <section className={`ref-certifications ${compact ? 'compact' : ''}`} id="laboratory-reports" data-ref-reveal>
    <div className="ref-shell ref-cert-head">
      <div><span className="ref-kicker">INDEPENDENT LABORATORY REPORTS</span><h2>Know who examined the stone — and what the report actually says.</h2></div>
      <p>Laboratory reports are issued by independent organisations, not by LuckGem. The relevant laboratory and report number belong to the individual gemstone record; this directory does not imply partnership or that every stone carries every report.</p>
    </div>

    <div className="ref-shell ref-cert-local">
      <div className="ref-cert-label"><ShieldCheck /><div><small>SRI LANKA</small><strong>Local testing and verification references</strong></div></div>
      <div className="ref-cert-local-grid">{local.map((lab, index) => <LabCard key={lab.id} lab={lab} featured={index === 1} />)}</div>
    </div>

    <div className="ref-shell ref-cert-international">
      <div className="ref-cert-label"><ExternalLink /><div><small>INTERNATIONAL</small><strong>Global report references clients may request or encounter</strong></div></div>
      <div className="ref-cert-logo-grid">{international.map((lab) => <a key={lab.id} href={lab.website} target="_blank" rel="noreferrer" className="ref-cert-logo-tile"><span>{lab.mark}</span><strong>{lab.name}</strong><small>{lab.country}</small><ArrowUpRight /></a>)}</div>
    </div>
  </section>;
}

export function CertificationFooterStrip() {
  const { certifications } = useContent();
  if (!certifications.length) return null;
  return <div className="ref-footer-labs"><span>Independent laboratory references</span><div>{certifications.slice(0, 6).map((lab) => <a key={lab.id} href={lab.website} target="_blank" rel="noreferrer" title={lab.name}>{lab.mark}</a>)}</div><small>Report issuer varies by gemstone. No affiliation implied.</small></div>;
}


export function LaboratoryReportCard({ item }: { item: { labName?: string; labReportNumber?: string; labReportUrl?: string; labReportImage?: string; certificate?: string } }) {
  if (!item.labName && !item.labReportNumber && !item.labReportUrl && !item.labReportImage) return null;
  return <section className="ref-shell ref-item-lab-report" data-ref-reveal>
    <div className="ref-item-lab-copy"><span className="ref-kicker">INDIVIDUAL LABORATORY REPORT</span><h2>The report belongs to this stone.</h2><p>{item.certificate || 'Laboratory details are recorded against this exact gemstone or jewellery reference.'}</p><div>{item.labName && <span><small>Laboratory</small><strong>{item.labName}</strong></span>}{item.labReportNumber && <span><small>Report no.</small><strong>{item.labReportNumber}</strong></span>}</div>{item.labReportUrl && <a href={item.labReportUrl} target="_blank" rel="noreferrer">Verify on the laboratory website <ArrowUpRight /></a>}</div>
    {item.labReportImage && <div className="ref-item-lab-image"><SmartImage src={item.labReportImage} alt={`${item.labName || 'Laboratory'} report`} fallbackLabel="Report image unavailable" /></div>}
  </section>;
}
