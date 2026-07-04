import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { getContent } from './lib/api';
import type { Content } from './types';
import Layout from './components/Layout';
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
import Admin from './pages/Admin';

const ContentContext = createContext<Content | null>(null);
export const useContent = () => {
  const value = useContext(ContentContext);
  if (!value) throw new Error('Content has not loaded');
  return value;
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }), [pathname]);
  return null;
}

function PageGate({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  return enabled ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
  const [content, setContent] = useState<Content | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getContent().then((value) => active && setContent(value)).catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [retry]);

  const fallback = useMemo<Content>(() => ({
    products: [], gems: [], journeys: [], stories: [], posts: [], pages: [],
    settings: {
      brandName: 'LuckGem Boutique', tagline: 'From Sri Lanka’s Earth to Your Story',
      heroTitle: 'GEM', heroOutline: 'STORIES', heroEyebrow: 'Natural gemstones · bespoke craft',
      heroIntro: 'A private Sri Lankan gemstone and jewellery studio.', heroVideo: 'https://videos.pexels.com/video-files/6263491/6263491-uhd_3840_2160_25fps.mp4',
      heroPoster: 'https://images.pexels.com/photos/6263066/pexels-photo-6263066.jpeg?auto=compress&cs=tinysrgb&w=1800', heroPrimaryLabel: 'Discover gem journeys', heroSecondaryLabel: 'Create your jewellery',
      whatsappNumber: '94770000000', email: 'hello@luckgem.example', instagram: '#', usdToLkr: 325,
      address: 'Sri Lanka', features: { products: true, gems: true, journeys: true, journal: true },
      footerHeadline: 'Find the stone. Shape the story.', footerText: 'Private gemstone sourcing and made-to-order jewellery.',
      seoTitle: 'LuckGem Boutique', seoDescription: 'Bespoke Sri Lankan gemstone jewellery and private gem journeys.'
    }
  }), []);

  useEffect(() => {
    const settings = content?.settings || fallback.settings;
    document.title = settings.seoTitle || settings.brandName;
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    meta.content = settings.seoDescription || settings.tagline;
  }, [content, fallback]);

  if (error && !content) {
    return <main className="state-page"><div><span className="eyebrow">Backend connection</span><h1>The showroom could not reach the local API.</h1><p>{error}</p><button className="button button-dark" onClick={() => { setError(''); setRetry((v) => v + 1); }}>Retry connection</button><p className="micro-copy">Start both services with <code>npm run dev</code>, or use the production build with <code>npm run build</code> and <code>npm start</code>.</p></div></main>;
  }

  if (!content) return <main className="state-page"><div className="loading-gem" /><p>Preparing the private showroom…</p></main>;

  const flags = content.settings.features;
  return (
    <ContentContext.Provider value={content || fallback}>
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
          <Route path="/contact" element={<Contact />} />
        </Route>
        <Route path="/admin/*" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ContentContext.Provider>
  );
}
