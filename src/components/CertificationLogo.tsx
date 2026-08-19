import type { CertificationLab } from '../types';

export type SupplementalCertificationMark = {
  id: string;
  name: string;
  shortName: string;
  image: string;
  scope: 'Sri Lanka' | 'International' | 'Industry';
  website?: string;
  verifyUrl?: string;
  tone?: 'light' | 'dark';
  note?: string;
};

export const LAB_LOGOS: Record<string, { src: string; tone?: 'light' | 'dark' }> = {
  'gic-colombo': { src: '/assets/certifications/transparent/gic.png' },
  'ggtl-sri-lanka': { src: '/assets/certifications/transparent/ggtl.png' },
  'gia': { src: '/assets/certifications/transparent/gia.png' },
  'gubelin': { src: '/assets/certifications/transparent/gubelin.png' },
  'ssef': { src: '/assets/certifications/transparent/ssef.png', tone: 'dark' },
  'grs': { src: '/assets/certifications/transparent/grs.png' },
};

export const SUPPLEMENTAL_CERTIFICATION_MARKS: SupplementalCertificationMark[] = [
  {
    id: 'cgl',
    name: 'Ceylon Gem Laboratory',
    shortName: 'CGL',
    image: '/assets/certifications/transparent/cgl.png',
    scope: 'Sri Lanka',
    website: 'https://www.ceylongemlaboratory.com/',
    tone: 'dark',
    note: 'Client-supplied laboratory mark. Use an item-specific report number where applicable.',
  },
  {
    id: 'eg-lab',
    name: 'E G Lab · Emteem Gem Laboratory',
    shortName: 'E G Lab',
    image: '/assets/certifications/transparent/eg-lab.png',
    scope: 'Sri Lanka',
    tone: 'dark',
    note: 'Client-supplied laboratory mark. Official verification URL can be configured in Admin when confirmed.',
  },
  {
    id: 'lanka-gem-lab',
    name: 'Lanka Gem Lab',
    shortName: 'LGL',
    image: '/assets/certifications/transparent/lanka-gem-lab.png',
    scope: 'Sri Lanka',
    note: 'Client-supplied laboratory mark. Displayed as an external reference, not a blanket LuckGem certification.',
  },
  {
    id: 'agl',
    name: 'American Gemological Laboratories',
    shortName: 'AGL',
    image: '/assets/certifications/transparent/agl.png',
    scope: 'International',
    website: 'https://www.aglgemlab.com/',
  },
  {
    id: 'slg',
    name: 'Scientific Laboratory for Gemstones',
    shortName: 'S.L.G.',
    image: '/assets/certifications/transparent/slg.png',
    scope: 'International',
    tone: 'dark',
    note: 'Client-supplied reference mark. Verify the actual issuing laboratory before attaching a report to a stone.',
  },
  {
    id: 'guild',
    name: 'GUILD Gem Laboratories',
    shortName: 'GUILD',
    image: '/assets/certifications/transparent/guild.png',
    scope: 'International',
    website: 'https://www.guildgemlab.com/',
  },
  {
    id: 'gem-jewellery-association-sri-lanka',
    name: 'Gem & Jewellery Association of Sri Lanka',
    shortName: 'Industry association',
    image: '/assets/certifications/transparent/gem-jewellery-association-sri-lanka.png',
    scope: 'Industry',
    note: 'Industry association reference mark supplied with the project; it is not presented as a gemological report issuer.',
  },
];

export default function CertificationLogo({ lab, compact = false }: { lab: CertificationLab; compact?: boolean }) {
  const logo = LAB_LOGOS[lab.id];
  return (
    <div className={`ref-lab-logo${compact ? ' compact' : ''}${logo?.tone ? ` ${logo.tone}` : ''}`}>
      {logo ? <img src={logo.src} alt={`${lab.name} logo`} loading="lazy" /> : <span>{lab.mark}</span>}
    </div>
  );
}
