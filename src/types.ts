export type FeatureFlags = { products: boolean; gems: boolean; journeys: boolean; journal: boolean; reviews?: boolean; learn?: boolean; finder?: boolean; aurora?: boolean };

export type Settings = {
  brandName: string;
  tagline: string;
  heroTitle: string;
  heroOutline: string;
  heroEyebrow: string;
  heroIntro: string;
  heroVideo: string;
  heroPoster: string;
  heroPrimaryLabel: string;
  heroSecondaryLabel: string;
  whatsappNumber: string;
  email: string;
  inquiryEmail?: string;
  instagram: string;
  facebook?: string;
  phone?: string;
  googleMapsUrl?: string;
  googlePlaceId?: string;
  businessHours?: string;
  businessDisplayName?: string;
  address: string;
  usdToLkr: number;
  features: FeatureFlags;
  footerHeadline: string;
  footerText: string;
  seoTitle: string;
  seoDescription: string;
  announcement?: string;
  digitalPartnerName?: string;
  digitalPartnerUrl?: string;
  auroraName?: string;
  auroraWelcome?: string;
};

export type ProductStatus = 'available' | 'low-stock' | 'one-of-one' | 'made-to-order' | 'reserved' | 'sold';

export type Product = {
  id: string; slug?: string; sku?: string; title: string; category: string; label: string; image: string; gallery?: string[];
  price?: number; currency?: string; productStatus?: ProductStatus | string; quantity?: number; customizable?: boolean;
  gemstone: string; species?: string; carat: string; origin: string; treatment: string; shape: string; cut: string;
  colour?: string; clarity?: string; certificate?: string; labName?: string; labReportNumber?: string; labReportUrl?: string; labReportImage?: string; dimensions?: string; metal: string; metalPurity?: string;
  setting: string; accentStones: string; totalAccentWeight?: string; band: string; ringSize?: string; production: string;
  warranty?: string; customOptions?: string[]; metalOptions?: string[]; gemstoneOptions?: string[]; shapeOptions?: string[];
  caratOptions?: string[]; settingOptions?: string[]; bandOptions?: string[]; ringSizeOptions?: string[];
  engravingAvailable?: boolean; description: string; longDescription?: string; featured?: boolean;
  published?: boolean; sortOrder?: number;
};

export type Gem = {
  id: string; slug?: string; sku?: string; name: string; image: string; gallery?: string[]; species: string; variety: string; carat: number; caratRange?: string;
  price?: number; currency?: string; productStatus?: ProductStatus | string; customizable?: boolean;
  shape: string; cut: string; colour: string; tone?: string; saturation?: string; origin: string; treatment: string;
  dimensions: string; clarity: string; phenomenon?: string; certificate: string; labName?: string; labReportNumber?: string; labReportUrl?: string; labReportImage?: string; availability: string;
  jewelleryTypeOptions?: string[]; metalOptions?: string[]; settingOptions?: string[]; ringSizeOptions?: string[];
  description?: string; buyingNotes?: string[]; featured?: boolean; published?: boolean;
};

export type Journey = {
  id: string; title: string; image: string; duration: string; pickup: string; group: string; usd: number; lkr: number;
  tag: string; summary: string; highlights: string[]; included: string[]; excluded?: string[]; notes: string;
  featured?: boolean; published?: boolean; sortOrder?: number;
};

export type Story = { id: string; eyebrow: string; title: string; body: string; image: string; steps?: string[]; published?: boolean };
export type Post = { id: string; slug?: string; title: string; excerpt: string; image: string; category?: string; readTime?: string; body?: string[]; featured?: boolean; published?: boolean };
export type Page = { id: string; slug: string; title: string; hero: string; body: string[]; image: string; published?: boolean };


export type CertificationLab = {
  id: string;
  name: string;
  mark: string;
  scope: string;
  country?: string;
  city?: string;
  description: string;
  website: string;
  verifyUrl?: string;
  address?: string;
  phone?: string;
  email?: string;
  image?: string;
  videoUrl?: string;
  note?: string;
  published?: boolean;
  sortOrder?: number;
};

export type CertificationTopic = {
  id: string;
  slug: string;
  category: string;
  title: string;
  eyebrow?: string;
  summary: string;
  body: string[];
  keyPoints?: string[];
  labIds?: string[];
  relatedPath?: string;
  relatedLabel?: string;
  published?: boolean;
  sortOrder?: number;
};

export type ReviewPlatform = {
  id: string;
  platform: string;
  region?: string;
  profileUrl?: string;
  externalId?: string;
  rating?: number;
  reviewCount?: number;
  recommendationPercent?: number;
  label?: string;
  badgeText?: string;
  provider?: 'google' | 'trustpilot' | 'manual' | string;
  published?: boolean;
  lastSyncedAt?: string;
  quote?: string;
  customerName?: string;
  reviewDate?: string;
  isDemo?: boolean;
};

export type Content = {
  products: Product[];
  gems: Gem[];
  journeys: Journey[];
  stories: Story[];
  posts: Post[];
  pages: Page[];
  reviews: ReviewPlatform[];
  certifications: CertificationLab[];
  certificationTopics: CertificationTopic[];
  settings: Settings;
};
