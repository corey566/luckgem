import { ArrowUpRight, Star } from 'lucide-react';
import { useContent } from '../App';

export default function ReviewSection({ compact = false }: { compact?: boolean }) {
  const { reviews } = useContent();
  const visible = reviews.slice(0, compact ? 3 : 6);
  if (!visible.length) return null;

  return <section className={`ref-review-section ${compact ? 'compact' : ''}`} data-ref-reveal>
    <div className="ref-shell ref-review-section-head">
      <div><span className="ref-kicker">CUSTOMER EXPERIENCES</span><h2>What the process feels like from the other side.</h2></div>
      <p>Temporary records marked “Sample review” are demo content. Verified Google, Trustpilot and regional reviews can replace them from Admin without changing this layout.</p>
    </div>
    <div className="ref-shell ref-review-section-grid">
      {visible.map((review) => <article className={review.isDemo ? 'demo' : ''} key={review.id}>
        <div className="ref-review-stars" aria-label={review.rating ? `${review.rating} out of 5` : 'Review'}>{Array.from({ length: 5 }).map((_, index) => <Star key={index} fill={review.rating && index < Math.round(review.rating) ? 'currentColor' : 'none'} />)}</div>
        <span>{review.isDemo ? 'SAMPLE REVIEW · NOT VERIFIED' : review.platform}</span>
        <blockquote>“{review.quote || review.label || 'Customer feedback source connected.'}”</blockquote>
        <footer><div><strong>{review.customerName || review.platform}</strong><small>{review.region || review.reviewDate || 'International'}</small></div>{review.profileUrl && <a href={review.profileUrl} target="_blank" rel="noreferrer" aria-label={`Open ${review.platform}`}><ArrowUpRight /></a>}</footer>
      </article>)}
    </div>
  </section>;
}
