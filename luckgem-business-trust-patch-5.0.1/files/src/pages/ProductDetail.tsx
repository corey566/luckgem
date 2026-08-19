import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';
import ReviewSection from '../components/ReviewSection';
import { LaboratoryReportCard } from '../components/CertificationSection';
import SmartImage from '../components/SmartImage';

function money(value: number | undefined, currency = 'USD') {
  if (!value || value <= 0) return 'Price on request';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value); }
  catch { return `${currency} ${value.toLocaleString()}`; }
}

function statusLabel(status = '') {
  return ({ available: 'Available now', 'low-stock': 'Low stock', 'one-of-one': 'One of one', 'made-to-order': 'Made to order', reserved: 'Reserved', sold: 'Sold' } as Record<string, string>)[status] || status || 'Made to order';
}

export default function ProductDetail() {
  const { id } = useParams();
  const { products } = useContent();
  const product = products.find((item) => item.id === id || item.slug === id);
  const [inquiry, setInquiry] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [mode, setMode] = useState<'general' | 'custom-quote'>('general');
  const [metal, setMetal] = useState('');
  const [gemstone, setGemstone] = useState('');
  const [shape, setShape] = useState('');
  const [carat, setCarat] = useState('');
  const [setting, setSetting] = useState('');
  const [band, setBand] = useState('');
  const [ringSize, setRingSize] = useState('');
  const [engraving, setEngraving] = useState('');

  if (!product) return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">JEWELLERY</span><h1>Design not found.</h1></div><Link className="ref-pill-button dark" to="/designs"><ArrowLeft /> Back to jewellery</Link></section></main>;

  const gallery = Array.from(new Set([product.image, ...(product.gallery || [])].filter(Boolean)));

  const selected = {
    Metal: metal || product.metalOptions?.[0] || product.metal,
    Gemstone: gemstone || product.gemstoneOptions?.[0] || product.gemstone,
    Shape: shape || product.shapeOptions?.[0] || product.shape,
    'Stone size': carat || product.caratOptions?.[0] || product.carat,
    Setting: setting || product.settingOptions?.[0] || product.setting,
    Band: band || product.bandOptions?.[0] || product.band,
    'Ring size': ringSize || product.ringSizeOptions?.[0] || product.ringSize || '',
    Engraving: engraving,
  };

  const specs = useMemo(() => [
    ['Reference', product.sku || product.id], ['Status', statusLabel(product.productStatus)], ['Gemstone', product.gemstone], ['Species', product.species], ['Carat direction', product.carat], ['Origin', product.origin], ['Treatment', product.treatment], ['Shape', product.shape], ['Cut', product.cut], ['Colour', product.colour], ['Clarity', product.clarity], ['Certificate', product.certificate], ['Dimensions', product.dimensions], ['Metal', product.metal], ['Purity', product.metalPurity], ['Setting', product.setting], ['Accent stones', product.accentStones], ['Band', product.band], ['Production', product.production], ['Warranty', product.warranty],
  ].filter(([, value]) => Boolean(value)), [product]);

  function options(values: string[] | undefined, fallback: string | undefined) { return Array.from(new Set([...(values || []), fallback || ''].filter(Boolean))); }

  return <main className="ref-detail">
    <div className="ref-shell"><Link className="ref-text-link" to="/designs"><ArrowLeft size={13} /> Jewellery</Link></div>
    <section className="ref-shell ref-detail-top" data-ref-reveal>
      <div className="ref-detail-gallery"><SmartImage src={gallery[activeImage] || product.image} alt={product.title} fallbackLabel="Jewellery image unavailable" />{gallery.length > 1 && <div className="ref-detail-thumbs">{gallery.map((image, index) => <button className={index === activeImage ? 'active' : ''} key={`${image}-${index}`} onClick={() => setActiveImage(index)}><SmartImage src={image} alt="Alternate view" fallbackLabel="View unavailable" /></button>)}</div>}</div>
      <aside className="ref-detail-panel"><span className="ref-kicker">{product.category} / {statusLabel(product.productStatus)}</span><h1>{product.title}</h1><p>{product.longDescription || product.description}</p>
        <div className="ref-detail-price"><div><small>Published specification</small><strong>{money(Number(product.price || 0), product.currency || 'USD')}</strong></div><div><small>Reference</small><strong>{product.sku || product.id}</strong></div></div>
        <div className="ref-detail-actions"><button className="primary" onClick={() => { setMode('general'); setInquiry(true); }}><MessageCircle size={14} /> Enquire about this piece</button><a href="#customize">Customize specification <ArrowRight size={14} /></a></div>
        <div className="ref-detail-notes"><span><small>Stone</small><strong>{product.gemstone}</strong></span><span><small>Metal</small><strong>{product.metal}</strong></span><span><small>Production</small><strong>{product.production}</strong></span></div>
      </aside>
    </section>

    <section className="ref-shell ref-detail-config" id="customize" data-ref-reveal>
      <div><span className="ref-kicker light">CUSTOM VERSION</span><h2>Keep the reference. Change what matters.</h2><p>The exact published specification keeps its catalogue price. A changed specification becomes a private quotation so the stone, metal and manufacturing choices can be priced properly.</p></div>
      <div><div className="ref-option-grid">
        {options(product.metalOptions, product.metal).length > 0 && <label><span>Metal</span><select value={selected.Metal} onChange={(e) => setMetal(e.target.value)}>{options(product.metalOptions, product.metal).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {options(product.gemstoneOptions, product.gemstone).length > 0 && <label><span>Gemstone</span><select value={selected.Gemstone} onChange={(e) => setGemstone(e.target.value)}>{options(product.gemstoneOptions, product.gemstone).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {options(product.shapeOptions, product.shape).length > 0 && <label><span>Shape</span><select value={selected.Shape} onChange={(e) => setShape(e.target.value)}>{options(product.shapeOptions, product.shape).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {options(product.caratOptions, product.carat).length > 0 && <label><span>Stone size</span><select value={selected['Stone size']} onChange={(e) => setCarat(e.target.value)}>{options(product.caratOptions, product.carat).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {options(product.settingOptions, product.setting).length > 0 && <label><span>Setting</span><select value={selected.Setting} onChange={(e) => setSetting(e.target.value)}>{options(product.settingOptions, product.setting).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {options(product.bandOptions, product.band).length > 0 && <label><span>Band</span><select value={selected.Band} onChange={(e) => setBand(e.target.value)}>{options(product.bandOptions, product.band).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {options(product.ringSizeOptions, product.ringSize).length > 0 && <label><span>Ring size</span><select value={selected['Ring size']} onChange={(e) => setRingSize(e.target.value)}>{options(product.ringSizeOptions, product.ringSize).map((value) => <option key={value}>{value}</option>)}</select></label>}
        {product.engravingAvailable && <label><span>Engraving</span><input value={engraving} onChange={(e) => setEngraving(e.target.value)} placeholder="Initials, date or short message" /></label>}
      </div><button className="ref-pill-button light wide" style={{ marginTop: 12 }} onClick={() => { setMode('custom-quote'); setInquiry(true); }}>Request private quote <ArrowRight /></button></div>
    </section>

    <section className="ref-shell ref-spec-section" data-ref-reveal><div className="ref-spec-head"><div><span className="ref-kicker">PRODUCT DOSSIER</span><h2>Everything important stays visible.</h2></div><p>Specifications are not decorative copy. They are the working record used by the customer, studio and Admin quote workflow.</p></div><div className="ref-spec-grid">{specs.map(([label, value]) => <div key={String(label)}><small>{label}</small><strong>{String(value)}</strong></div>)}</div></section>

    <LaboratoryReportCard item={product} />

    <ReviewSection compact />

    <QuickInquiry open={inquiry} onClose={() => setInquiry(false)} subject={`${mode === 'custom-quote' ? 'Custom quote' : 'Jewellery enquiry'}: ${product.title}`} itemId={product.id} itemType="product" requestedAction={mode} configuration={mode === 'custom-quote' ? selected : {}} sourcePrice={Number(product.price || 0) || undefined} currency={product.currency || 'USD'} />
  </main>;
}
