import { ArrowUpRight, Clock3, Facebook, Instagram, MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { useContent } from '../App';
import { whatsappUrl } from '../lib/api';

export default function BusinessProof({ mobileOnly = false }: { mobileOnly?: boolean }) {
  const { settings, reviews } = useContent();
  const google = reviews.find((review) => /google/i.test(review.platform));
  return <section className={`ref-business-proof ${mobileOnly ? 'mobile-only' : ''}`} aria-label="LuckGem business details">
    <a href={settings.googleMapsUrl || '/contact'} target={settings.googleMapsUrl ? '_blank' : undefined} rel="noreferrer">
      <MapPin /><span><small>VISIT</small><strong>Hikkaduwa studio</strong><em>{settings.address}</em></span><ArrowUpRight />
    </a>
    <a href={`tel:${(settings.phone || settings.whatsappNumber).replace(/[^+\d]/g, '')}`}>
      <Phone /><span><small>CALL</small><strong>{settings.phone || '+94 77 845 5936'}</strong><em>{settings.businessHours || 'Private appointments'}</em></span><ArrowUpRight />
    </a>
    <a href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to enquire about jewellery or gemstones.')} target="_blank" rel="noreferrer">
      <MessageCircle /><span><small>WHATSAPP</small><strong>Talk to the studio</strong><em>Jewellery · stones · quotes</em></span><ArrowUpRight />
    </a>
    {google && <a href={google.profileUrl} target="_blank" rel="noreferrer">
      <Star /><span><small>GOOGLE</small><strong>{google.rating?.toFixed(1)} / 5</strong><em>{google.reviewCount} public reviews</em></span><ArrowUpRight />
    </a>}
    <div className="ref-business-socials">
      <a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>
      {settings.facebook && <a href={settings.facebook} target="_blank" rel="noreferrer"><Facebook /> Facebook</a>}
      <span><Clock3 /> {settings.businessHours || 'By appointment'}</span>
    </div>
  </section>;
}
