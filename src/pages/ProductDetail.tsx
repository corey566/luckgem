import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, MoveUpRight } from 'lucide-react';
import { useContent } from '../App';
import QuickInquiry from '../components/QuickInquiry';

export default function ProductDetail() {
  const { id } = useParams();
  const { products } = useContent();
  const product = products.find((item) => item.id === id || item.slug === id);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [active, setActive] = useState(0);

  if (!product) return <main className="state-page"><div><h1>Design not found.</h1><Link to="/designs">Back to jewellery</Link></div></main>;

  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const specs = [
    ['Gemstone', product.gemstone], ['Species', product.species], ['Carat direction', product.carat],
    ['Origin', product.origin], ['Treatment', product.treatment], ['Shape', product.shape],
    ['Cut', product.cut], ['Colour', product.colour], ['Clarity', product.clarity],
    ['Certificate', product.certificate], ['Dimensions', product.dimensions], ['Metal', product.metal],
    ['Purity', product.metalPurity], ['Setting', product.setting], ['Accent stones', product.accentStones],
    ['Accent weight', product.totalAccentWeight], ['Band', product.band], ['Ring size', product.ringSize],
    ['Production', product.production], ['Warranty', product.warranty]
  ].filter(([, value]) => value);

  return <main className="detail-page">
    <Link className="back-link" to="/designs"><ArrowLeft /> Jewellery directions</Link>

    <section className="detail-grid">
      <div className="detail-gallery">
        <div className="detail-media">
          <img src={gallery[active]} alt={product.title} />
          <span>{product.label}</span>
        </div>
        {gallery.length > 1 && <div className="detail-thumbs" aria-label="Product image gallery">
          {gallery.map((image, index) => (
            <button className={index === active ? 'active' : ''} key={`${image}-${index}`} onClick={() => setActive(index)} aria-label={`View image ${index + 1}`}>
              <img src={image} alt="" loading="lazy" />
            </button>
          ))}
        </div>}
      </div>

      <aside className="detail-copy">
        <span className="eyebrow">{product.category}</span>
        <h1>{product.title}</h1>
        <p className="detail-lead">{product.description}</p>
        <div className="detail-highlight-list">
          <span><small>Stone direction</small><strong>{product.gemstone} · {product.carat}</strong></span>
          <span><small>Metal direction</small><strong>{product.metal} · {product.metalPurity}</strong></span>
          <span><small>Production</small><strong>{product.production}</strong></span>
        </div>
        <button className="button button-dark button-wide" onClick={() => setInquiryOpen(true)}><MessageCircle /> Ask about this design</button>
        <p className="micro-copy">A quotation is prepared after the gemstone, metal, dimensions and sizing are confirmed.</p>
      </aside>
    </section>

    <section className="spec-section">
      <div className="spec-intro"><span className="eyebrow">Technical direction</span><h2>A clear starting brief for sourcing and design.</h2><p>{product.longDescription}</p></div>
      <div className="spec-grid">{specs.map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
    </section>

    {!!product.customOptions?.length && <section className="custom-options"><span className="eyebrow">Personalise the direction</span><div>{product.customOptions.map((option, index) => <article key={option}><small>{String(index + 1).padStart(2, '0')}</small><h3>{option}</h3></article>)}</div></section>}

    <section className="detail-note">
      <div><span className="eyebrow">Built around the exact stone</span><h2>Every proportion is refined for the gemstone you choose.</h2></div>
      <p>Depth, spread, colour, inclusions, comfort and everyday wear all influence the final setting. The design is adjusted before production rather than forced around a generic centre stone.</p>
      <Link to="/gemstones">Explore gemstone profiles <MoveUpRight /></Link>
    </section>
    <QuickInquiry open={inquiryOpen} onClose={() => setInquiryOpen(false)} subject={product.title} itemId={product.id} />
  </main>;
}
