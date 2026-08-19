import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BadgeCheck, ExternalLink, Film, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useContent } from '../App';
import type { CertificationLab } from '../types';
import SmartImage from './SmartImage';
import CertificationLogo, { SUPPLEMENTAL_CERTIFICATION_MARKS } from './CertificationLogo';

function LabCard({ lab, featured = false }: { lab: CertificationLab; featured?: boolean }) {
  return <article className={`ref-lab-card ${featured ? 'featured' : ''}`}>
    {lab.image && <div className="ref-lab-card-media"><SmartImage src={lab.image} alt={`${lab.name} laboratory`} fallbackLabel="Laboratory image unavailable" /></div>}
    <div className="ref-lab-card-body">
      <CertificationLogo lab={lab} />
      <small>{lab.scope}</small>
      <h3>{lab.name}</h3>
      <p>{lab.description}</p>
      <div className="ref-lab-meta">
        {lab.city && <span><MapPin /> {lab.city}</span>}
        {lab.phone && <a href={`tel:${lab.phone.replace(/[^+\d]/g, '')}`}><Phone /> {lab.phone}</a>}
      </div>
      <div className="ref-lab-actions">
        {lab.website && <a href={lab.website} target="_blank" rel="noreferrer">Official site <ArrowUpRight /></a>}
        {lab.verifyUrl && <a href={lab.verifyUrl} target="_blank" rel="noreferrer">Verify report <BadgeCheck /></a>}
        {lab.videoUrl && <a href={lab.videoUrl} target="_blank" rel="noreferrer">Official video <Film /></a>}
      </div>
      {lab.note && <em>{lab.note}</em>}
    </div>
  </article>;
}

function SupplementalMark({ mark }: { mark: (typeof SUPPLEMENTAL_CERTIFICATION_MARKS)[number] }) {
  const content = <>
    <div className={`ref-supplemental-logo ${mark.tone || ''}`}><img src={mark.image} alt={`${mark.name} logo`} loading="lazy" /></div>
    <span><strong>{mark.shortName}</strong><small>{mark.name}</small></span>
    {mark.website && <ArrowUpRight />}
  </>;
  return mark.website
    ? <a className="ref-supplemental-mark" href={mark.website} target="_blank" rel="noreferrer">{content}</a>
    : <div className="ref-supplemental-mark" aria-label={mark.name}>{content}</div>;
}

export default function CertificationSection({ compact = false }: { compact?: boolean }) {
  const { certifications } = useContent();
  const visible = certifications.filter((lab) => lab.published !== false);
  const local = visible.filter((lab) => /Sri Lanka/i.test(lab.scope));
  const international = visible.filter((lab) => !/Sri Lanka/i.test(lab.scope));
  if (!visible.length && !SUPPLEMENTAL_CERTIFICATION_MARKS.length) return null;

  return <section className={`ref-certifications ref-certifications-visible ${compact ? 'compact' : ''}`} id="laboratory-reports" data-ref-reveal>
    <div className="ref-shell ref-cert-head">
      <div><span className="ref-kicker">CERTIFICATION & LABORATORY VERIFICATION</span><h2>See the laboratory. See the report. Know which stone it belongs to.</h2></div>
      <p>LuckGem does not issue independent gemological reports. When a report exists, its laboratory, report number and verification link stay attached to that exact gemstone. The laboratory marks below are recognition and verification references—not endorsements or blanket certifications for every stone.</p>
    </div>

    <div className="ref-shell ref-cert-local">
      <div className="ref-cert-label"><ShieldCheck /><div><small>SRI LANKA</small><strong>Local gem-testing and report-verification references</strong></div></div>
      {local.length > 0 && <div className="ref-cert-local-grid">{local.map((lab, index) => <LabCard key={lab.id} lab={lab} featured={index === 1} />)}</div>}
      <div className="ref-supplemental-group">
        <div className="ref-supplemental-copy"><small>SUPPLIED LOCAL MARKS</small><strong>Independent laboratory and industry references</strong><p>These transparent marks are kept separate from LuckGem branding. A logo never substitutes for an item-specific report number and verification link.</p></div>
        <div className="ref-supplemental-grid">{SUPPLEMENTAL_CERTIFICATION_MARKS.filter((mark) => mark.scope !== 'International').map((mark) => <SupplementalMark key={mark.id} mark={mark} />)}</div>
      </div>
    </div>

    <div className="ref-shell ref-cert-international">
      <div className="ref-cert-label"><ExternalLink /><div><small>INTERNATIONAL</small><strong>Global report issuers clients may request or encounter</strong></div></div>
      {international.length > 0 && <div className="ref-cert-logo-grid">{international.map((lab) => <a key={lab.id} href={lab.website} target="_blank" rel="noreferrer" className="ref-cert-logo-tile"><CertificationLogo lab={lab} compact /><strong>{lab.name}</strong><small>{lab.country}</small><span className="ref-cert-tile-action">Official laboratory <ArrowUpRight /></span></a>)}</div>}
      <div className="ref-supplemental-group international">
        <div className="ref-supplemental-copy"><small>ADDITIONAL INTERNATIONAL MARKS</small><strong>Separated from the original reference sheet</strong><p>AGL, S.L.G. and GUILD are now individual transparent assets so the site can size each mark correctly on desktop, tablet and mobile.</p></div>
        <div className="ref-supplemental-grid">{SUPPLEMENTAL_CERTIFICATION_MARKS.filter((mark) => mark.scope === 'International').map((mark) => <SupplementalMark key={mark.id} mark={mark} />)}</div>
      </div>
    </div>

    <div className="ref-shell ref-cert-knowledge-cta">
      <div><span className="ref-kicker">50-TOPIC KNOWLEDGE LIBRARY</span><h3>Understand reports before you rely on them.</h3><p>Explore report verification, treatment, origin, the 4Cs + 3, laboratory references and the steps LuckGem uses to keep documentation attached to the correct stone.</p></div>
      <Link className="ref-pill-button dark" to="/learn/certification">Open certification knowledge <ArrowRight /></Link>
    </div>
  </section>;
}

export function CertificationFooterStrip() {
  const { certifications } = useContent();
  const visible = certifications.filter((lab) => lab.published !== false);
  const supplemental = SUPPLEMENTAL_CERTIFICATION_MARKS.filter((mark) => mark.scope !== 'Industry');
  if (!visible.length && !supplemental.length) return null;

  return <div className="ref-footer-lab-strip" aria-label="Independent gemological laboratory references">
    <div className="ref-footer-lab-copy">
      <small>INDEPENDENT REPORT REFERENCES</small>
      <Link to="/learn/certification">Gem reports & verification <ArrowRight /></Link>
    </div>
    <div className="ref-footer-lab-logos">
      {visible.map((lab) => <a key={lab.id} href={lab.verifyUrl || lab.website} target="_blank" rel="noreferrer" title={`${lab.name} — ${lab.verifyUrl ? 'verify report' : 'official site'}`}>
        <CertificationLogo lab={lab} compact />
        <span>{lab.mark}</span>
      </a>)}
      {supplemental.map((mark) => mark.website
        ? <a key={mark.id} href={mark.verifyUrl || mark.website} target="_blank" rel="noreferrer" title={mark.name}><img src={mark.image} alt={`${mark.name} mark`} loading="lazy" /><span>{mark.shortName}</span></a>
        : <div key={mark.id} title={mark.name}><img src={mark.image} alt={`${mark.name} mark`} loading="lazy" /><span>{mark.shortName}</span></div>
      )}
    </div>
    <p>Report issuer varies by gemstone. Verify the report with the issuing laboratory.</p>
  </div>;
}

export function LaboratoryReportCard({ item }: { item: { labName?: string; labReportNumber?: string; labReportUrl?: string; labReportImage?: string; certificate?: string } }) {
  if (!item.labName && !item.labReportNumber && !item.labReportUrl && !item.labReportImage) return null;
  return <section className="ref-shell ref-item-lab-report" data-ref-reveal>
    <div className="ref-item-lab-copy"><span className="ref-kicker">INDIVIDUAL LABORATORY REPORT</span><h2>The report belongs to this stone.</h2><p>{item.certificate || 'Laboratory details are recorded against this exact gemstone or jewellery reference.'}</p><div>{item.labName && <span><small>Laboratory</small><strong>{item.labName}</strong></span>}{item.labReportNumber && <span><small>Report no.</small><strong>{item.labReportNumber}</strong></span>}</div>{item.labReportUrl && <a href={item.labReportUrl} target="_blank" rel="noreferrer">Verify on the laboratory website <ArrowUpRight /></a>}<Link to="/learn/certification">Understand this kind of report <ArrowRight /></Link></div>
    {item.labReportImage && <div className="ref-item-lab-image"><SmartImage src={item.labReportImage} alt={`${item.labName || 'Laboratory'} report`} fallbackLabel="Report image unavailable" /></div>}
  </section>;
}
