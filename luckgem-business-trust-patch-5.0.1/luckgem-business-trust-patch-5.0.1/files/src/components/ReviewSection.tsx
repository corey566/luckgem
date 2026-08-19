import { ArrowUpRight, Facebook, Instagram, Star } from 'lucide-react';
import { useContent } from '../App';

function Stars({ rating = 0 }: { rating?: number }) {
  return <div className="ref-review-stars" aria-label={`${rating} out of 5 stars`}>
    {Array.from({ length: 5 }).map((_, index) => {
      const fill = Math.max(0, Math.min(1, rating - index)) * 100;
      return <span className="ref-review-star" key={index}><Star className="base" /><span style={{ width: `${fill}%` }}><Star className="fill" fill="currentColor" /></span></span>;
    })}
  </div>;
}

export default function ReviewSection({ compact = false }: { compact?: boolean }) {
  const { reviews, settings } = useContent();
  const google = reviews.find((review) => /google/i.test(review.platform) && review.published && review.profileUrl && Number(review.rating) > 0);
  const trustpilot = reviews.find((review) => /trustpilot/i.test(review.platform) && review.published && review.profileUrl && Number(review.rating) > 0);
  const facebookProof = reviews.find((review) => /facebook/i.test(review.platform) && review.published && review.profileUrl && Number(review.recommendationPercent) > 0);
  const platformReviews = [google, trustpilot].filter(Boolean);

  return <section className={`ref-review-section ${compact ? 'compact' : ''}`} data-ref-reveal>
    <div className="ref-shell ref-review-section-head">
      <div><span className="ref-kicker">PUBLIC REVIEWS & SOCIAL PROOF</span><h2>Open the source. Read the public record.</h2></div>
      <p>LuckGem only publishes review-platform ratings that can be checked on the linked public profile. No sample customers, invented quotations or placeholder Trustpilot scores are shown.</p>
    </div>
    <div className="ref-shell ref-review-platform-grid">
      {platformReviews.map((review) => <a className={`ref-review-platform-card ${/google/i.test(review!.platform) ? 'google' : 'trustpilot'}`} key={review!.id} href={review!.profileUrl} target="_blank" rel="noreferrer">
        <div className="ref-review-platform-top"><span className="ref-platform-name">{/google/i.test(review!.platform) ? 'Google Reviews' : 'Trustpilot'}</span><ArrowUpRight /></div>
        <Stars rating={review!.rating} />
        <strong>{Number(review!.rating).toFixed(1)} <small>/ 5</small></strong>
        <p>Based on {Number(review!.reviewCount || 0).toLocaleString()} public {Number(review!.reviewCount || 0) === 1 ? 'review' : 'reviews'}.</p>
        <footer><span>{review!.label || 'Public business profile'}</span><em>Read the source on {review!.platform}</em></footer>
      </a>)}
      {facebookProof && <a className="ref-review-platform-card facebook-proof" href={facebookProof.profileUrl} target="_blank" rel="noreferrer"><div className="ref-review-platform-top"><span className="ref-platform-name"><Facebook /> Facebook</span><ArrowUpRight /></div><div className="ref-facebook-proof"><strong>{Number(facebookProof.recommendationPercent)}%</strong><span>recommend</span></div><p>Based on {Number(facebookProof.reviewCount || 0)} public reviews / recommendations.</p><footer><span>{facebookProof.label}</span><em>Open the public Facebook profile</em></footer></a>}
      <a className="ref-review-platform-card social instagram" href={settings.instagram} target="_blank" rel="noreferrer"><div className="ref-review-platform-top"><span className="ref-platform-name"><Instagram /> Instagram</span><ArrowUpRight /></div><strong>@luckgem_boutique</strong><p>Jewellery, gemstones and current studio work published by LuckGem.</p><footer><span>Open official social profile</span><em>LuckGem Boutique</em></footer></a>
      
    </div>
  </section>;
}
