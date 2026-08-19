import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';
import ReviewSection from '../components/ReviewSection';
import { LaboratoryReportCard } from '../components/CertificationSection';
import SmartImage from '../components/SmartImage';

function money(value: number | undefined, currency = 'USD') {
  if (!value) return 'Price on request';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value); }
  catch { return `${currency} ${value.toLocaleString()}`; }
}

export default function GemDetail() {
  const { id } = useParams();
  const { gems } = useContent();
  const gem = gems.find((item) => item.id === id || item.slug === id);
  const [inquiry, setInquiry] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [jewelleryType, setJewelleryType] = useState('');
  const [metal, setMetal] = useState('');
  const [setting, setSetting] = useState('');
  const [ringSize, setRingSize] = useState('');
  if (!gem) return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">GEMSTONE</span><h1>Stone not found.</h1></div><Link className="ref-pill-button dark" to="/gemstones"><ArrowLeft /> Back to gemstones</Link></section></main>;

  const gallery = Array.from(new Set([gem.image, ...(gem.gallery || [])].filter(Boolean)));
  const pick = (values: string[] | undefined, fallback = '') => Array.from(new Set([...(values || []), fallback].filter(Boolean)));
  const configuration = {
    Gemstone: gem.name,
    'Jewellery type': jewelleryType || gem.jewelleryTypeOptions?.[0] || 'Ring',
    Metal: metal || gem.metalOptions?.[0] || '18K Yellow Gold',
    Setting: setting || gem.settingOptions?.[0] || 'Stone-led setting',
    'Ring size': ringSize || gem.ringSizeOptions?.[0] || '',
  };
  const specs = [
    ['Reference', gem.sku || gem.id], ['Species', gem.species], ['Variety', gem.variety], ['Weight', `${gem.carat} ct`], ['Shape', gem.shape], ['Cut', gem.cut], ['Dimensions', gem.dimensions], ['Colour', gem.colour], ['Tone', gem.tone], ['Saturation', gem.saturation], ['Clarity', gem.clarity], ['Origin', gem.origin], ['Treatment', gem.treatment], ['Certificate', gem.certificate], ['Availability', gem.availability],
  ].filter(([, value]) => Boolean(value));

  return <main className="ref-detail">
    <div className="ref-shell"><Link className="ref-text-link" to="/gemstones"><ArrowLeft size={13} /> Gemstones</Link></div>
    <section className="ref-shell ref-detail-top" data-ref-reveal><div className="ref-detail-gallery"><SmartImage src={gallery[activeImage] || gem.image} alt={gem.name} fallbackLabel="Gemstone image unavailable" />{gallery.length > 1 && <div className="ref-detail-thumbs">{gallery.map((image, index) => <button className={index === activeImage ? 'active' : ''} key={`${image}-${index}`} onClick={() => setActiveImage(index)}><SmartImage src={image} alt="Alternate view" fallbackLabel="View unavailable" /></button>)}</div>}</div><aside className="ref-detail-panel"><span className="ref-kicker">{gem.variety} / {gem.origin}</span><h1>{gem.name}</h1><p>{gem.description || 'A documented gemstone profile prepared as a starting point for selection, comparison and custom jewellery.'}</p><div className="ref-detail-price"><div><small>Stone price</small><strong>{money(Number(gem.price || 0), gem.currency || 'USD')}</strong></div><div><small>Weight</small><strong>{gem.carat} ct</strong></div></div><div className="ref-detail-actions"><button className="primary" onClick={() => setInquiry(true)}><MessageCircle size={14} /> Enquire about this stone</button><a href="#build">Build around this stone <ArrowRight size={14} /></a></div><div className="ref-detail-notes"><span><small>Treatment</small><strong>{gem.treatment}</strong></span><span><small>Certificate</small><strong>{gem.certificate || 'Ask the studio'}</strong></span><span><small>Dimensions</small><strong>{gem.dimensions}</strong></span></div></aside></section>

    <section className="ref-shell ref-detail-config" id="build" data-ref-reveal><div><span className="ref-kicker light">STONE-LED DESIGN</span><h2>Let the gemstone become the brief.</h2><p>Select the jewellery direction and metal you have in mind. The studio receives the exact gemstone reference together with your choices and prepares a quote around the actual stone.</p></div><div><div className="ref-option-grid"><label><span>Jewellery type</span><select value={configuration['Jewellery type']} onChange={(e) => setJewelleryType(e.target.value)}>{pick(gem.jewelleryTypeOptions, 'Ring').map((value) => <option key={value}>{value}</option>)}</select></label><label><span>Metal</span><select value={configuration.Metal} onChange={(e) => setMetal(e.target.value)}>{pick(gem.metalOptions, '18K Yellow Gold').map((value) => <option key={value}>{value}</option>)}</select></label><label><span>Setting direction</span><select value={configuration.Setting} onChange={(e) => setSetting(e.target.value)}>{pick(gem.settingOptions, 'Stone-led setting').map((value) => <option key={value}>{value}</option>)}</select></label>{pick(gem.ringSizeOptions).length > 0 && <label><span>Ring size</span><select value={configuration['Ring size']} onChange={(e) => setRingSize(e.target.value)}>{pick(gem.ringSizeOptions).map((value) => <option key={value}>{value}</option>)}</select></label>}</div><button className="ref-pill-button light wide" style={{ marginTop: 12 }} onClick={() => setInquiry(true)}>Request a stone-led quote <ArrowRight /></button></div></section>

    <section className="ref-shell ref-spec-section" data-ref-reveal><div className="ref-spec-head"><div><span className="ref-kicker">STONE DOSSIER</span><h2>The facts stay beside the beauty.</h2></div><p>These fields are also visible in Admin so the team can maintain the same factual record used on the customer-facing page.</p></div><div className="ref-spec-grid">{specs.map(([label, value]) => <div key={String(label)}><small>{label}</small><strong>{String(value)}</strong></div>)}</div></section>

    <LaboratoryReportCard item={gem} />

    <ReviewSection compact />

    <QuickInquiry open={inquiry} onClose={() => setInquiry(false)} subject={`Gemstone enquiry: ${gem.name}`} itemId={gem.id} itemType="gem" requestedAction="gem-custom" configuration={configuration} sourcePrice={Number(gem.price || 0) || undefined} currency={gem.currency || 'USD'} />
  </main>;
}
