import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { getContent } from './lib/api';
import type { Content, FeatureFlags, Settings } from './types';
import { fallbackContent } from './fallbackContent';
import Layout from './components/Layout';
import SiteErrorBoundary from './components/SiteErrorBoundary';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Gems from './pages/Gems';
import GemDetail from './pages/GemDetail';
import Journeys from './pages/Journeys';
import JourneyDetail from './pages/JourneyDetail';
import About from './pages/About';
import Journal from './pages/Journal';
import JournalDetail from './pages/JournalDetail';
import PageContent from './pages/PageContent';
import Contact from './pages/Contact';
import Create from './pages/Create';
import Learn from './pages/Learn';
import CertificationHub from './pages/CertificationHub';
import CertificationTopicDetail from './pages/CertificationTopicDetail';
import Occasions from './pages/Occasions';
import Admin from './pages/Admin';
import QuoteView from './pages/QuoteView';
import NotFound from './pages/NotFound';
import StartupScreen from './components/StartupScreen';

const ContentContext = createContext<Content>(fallbackContent);
export const useContent = () => useContext(ContentContext);

function safeArray<T extends object>(value: unknown, fallback: T[]): T[] {
  if (!Array.isArray(value)) return fallback;
  const clean = value.filter((item): item is T => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
  return clean.length || value.length === 0 ? clean : fallback;
}

function safeText(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function normalizeSettings(value: unknown): Settings {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Partial<Settings>
    : {};
  const sourceFeatures: Partial<FeatureFlags> = source.features && typeof source.features === 'object'
    ? source.features
    : {};

  return {
    ...fallbackContent.settings,
    ...source,
    brandName: safeText(source.brandName, fallbackContent.settings.brandName),
    tagline: safeText(source.tagline, fallbackContent.settings.tagline),
    heroTitle: safeText(source.heroTitle, fallbackContent.settings.heroTitle),
    heroOutline: safeText(source.heroOutline, fallbackContent.settings.heroOutline),
    heroEyebrow: safeText(source.heroEyebrow, fallbackContent.settings.heroEyebrow),
    heroIntro: safeText(source.heroIntro, fallbackContent.settings.heroIntro),
    heroVideo: safeText(source.heroVideo, fallbackContent.settings.heroVideo),
    heroPoster: safeText(source.heroPoster, fallbackContent.settings.heroPoster),
    heroPrimaryLabel: safeText(source.heroPrimaryLabel, fallbackContent.settings.heroPrimaryLabel),
    heroSecondaryLabel: safeText(source.heroSecondaryLabel, fallbackContent.settings.heroSecondaryLabel),
    whatsappNumber: safeText(source.whatsappNumber, fallbackContent.settings.whatsappNumber),
    email: safeText(source.email, fallbackContent.settings.email),
    instagram: safeText(source.instagram, fallbackContent.settings.instagram),
    facebook: safeText(source.facebook, fallbackContent.settings.facebook || ''),
    phone: safeText(source.phone, fallbackContent.settings.phone || ''),
    googleMapsUrl: safeText(source.googleMapsUrl, fallbackContent.settings.googleMapsUrl || ''),
    googlePlaceId: safeText(source.googlePlaceId, fallbackContent.settings.googlePlaceId || ''),
    businessHours: safeText(source.businessHours, fallbackContent.settings.businessHours || ''),
    businessDisplayName: safeText(source.businessDisplayName, fallbackContent.settings.businessDisplayName || ''),
    address: safeText(source.address, fallbackContent.settings.address),
    footerHeadline: safeText(source.footerHeadline, fallbackContent.settings.footerHeadline),
    footerText: safeText(source.footerText, fallbackContent.settings.footerText),
    seoTitle: safeText(source.seoTitle, fallbackContent.settings.seoTitle),
    seoDescription: safeText(source.seoDescription, fallbackContent.settings.seoDescription),
    announcement: typeof source.announcement === 'string' ? source.announcement : fallbackContent.settings.announcement,
    digitalPartnerName: safeText(source.digitalPartnerName, fallbackContent.settings.digitalPartnerName || 'Afluma.com'),
    digitalPartnerUrl: safeText(source.digitalPartnerUrl, fallbackContent.settings.digitalPartnerUrl || 'https://afluma.com'),
    auroraName: safeText(source.auroraName, fallbackContent.settings.auroraName || 'Aurora AI'),
    auroraWelcome: safeText(source.auroraWelcome, fallbackContent.settings.auroraWelcome || 'Ask about jewellery, gemstones and the LuckGem process.'),
    usdToLkr: Number.isFinite(Number(source.usdToLkr)) ? Number(source.usdToLkr) : fallbackContent.settings.usdToLkr,
    features: {
      products: sourceFeatures.products !== false,
      gems: sourceFeatures.gems !== false,
      journeys: sourceFeatures.journeys !== false,
      journal: sourceFeatures.journal !== false,
      reviews: sourceFeatures.reviews !== false,
      learn: sourceFeatures.learn !== false,
      finder: sourceFeatures.finder !== false,
      aurora: sourceFeatures.aurora !== false,
    },
  };
}

function normalizeContent(value: Partial<Content> | null | undefined): Content {
  const source = value && typeof value === 'object' ? value : {};
  return {
    products: safeArray(source.products, fallbackContent.products),
    gems: safeArray(source.gems, fallbackContent.gems),
    journeys: safeArray(source.journeys, fallbackContent.journeys),
    stories: safeArray(source.stories, fallbackContent.stories),
    posts: safeArray(source.posts, fallbackContent.posts),
    pages: safeArray(source.pages, fallbackContent.pages),
    reviews: safeArray(source.reviews, fallbackContent.reviews),
    certifications: safeArray(source.certifications, fallbackContent.certifications),
    certificationTopics: safeArray(source.certificationTopics, fallbackContent.certificationTopics),
    settings: normalizeSettings(source.settings),
  } as Content;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 20);
      return () => window.clearTimeout(timer);
    }
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } catch {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

function PageGate({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  return enabled ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
  // Render the packaged showroom immediately. The API refreshes it in the background.
  // This deliberately avoids holding the whole website behind a loading state.
  const [content, setContent] = useState<Content>(fallbackContent);
  const [startupVisible, setStartupVisible] = useState(true);

  useEffect(() => {
    let active = true;
    getContent()
      .then((value) => {
        if (active) setContent(normalizeContent(value));
      })
      .catch((error) => {
        console.warn('LuckGem CMS is unavailable; continuing with the packaged showroom snapshot.', error);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const settings = content.settings || fallbackContent.settings;
    document.title = settings.seoTitle || settings.brandName || 'LuckGem Boutique';
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = settings.seoDescription || settings.tagline || '';
  }, [content]);

  const flags = content.settings?.features || fallbackContent.settings.features;

  return (
    <SiteErrorBoundary>
      <ContentContext.Provider value={content}>
        <StartupScreen visible={startupVisible} onComplete={() => setStartupVisible(false)} />
        <ScrollToTop />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/designs" element={<PageGate enabled={flags.products}><Products /></PageGate>} />
            <Route path="/designs/:id" element={<PageGate enabled={flags.products}><ProductDetail /></PageGate>} />
            <Route path="/gemstones" element={<PageGate enabled={flags.gems}><Gems /></PageGate>} />
            <Route path="/gemstones/:id" element={<PageGate enabled={flags.gems}><GemDetail /></PageGate>} />
            <Route path="/journeys" element={<PageGate enabled={flags.journeys}><Journeys /></PageGate>} />
            <Route path="/journeys/:id" element={<PageGate enabled={flags.journeys}><JourneyDetail /></PageGate>} />
            <Route path="/about" element={<About />} />
            <Route path="/craft" element={<PageContent slug="craft" />} />
            <Route path="/aftercare" element={<PageContent slug="aftercare" />} />
            <Route path="/journal" element={<PageGate enabled={flags.journal}><Journal /></PageGate>} />
            <Route path="/journal/:id" element={<PageGate enabled={flags.journal}><JournalDetail /></PageGate>} />
            <Route path="/create" element={<Create />} />
            <Route path="/occasions" element={<Occasions />} />
            <Route path="/learn" element={<PageGate enabled={flags.learn !== false}><Learn /></PageGate>} />
            <Route path="/learn/certification" element={<PageGate enabled={flags.learn !== false}><CertificationHub /></PageGate>} />
            <Route path="/learn/certification/:id" element={<PageGate enabled={flags.learn !== false}><CertificationTopicDetail /></PageGate>} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/quote/:token" element={<QuoteView />} />
          </Route>
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ContentContext.Provider>
    </SiteErrorBoundary>
  );
}
