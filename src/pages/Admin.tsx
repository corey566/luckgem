import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  BarChart3, BookOpen, CheckCircle2, Database, FileText, Gem, Images, Inbox, LayoutDashboard,
  LogOut, Map, PackageOpen, Plus, RefreshCw, Save, Search, Settings as SettingsIcon, ShieldCheck,
  Trash2, Upload, X, ExternalLink, Copy, Eye, EyeOff, Mail, Star
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { api, adminHeaders } from '../lib/api';

type Dashboard = Record<string, any>;
type FieldType = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'array' | 'media';
type Field = { key: string; label: string; type?: FieldType; options?: string[]; help?: string; required?: boolean; min?: number; step?: number };
type EditorState = { collection: string; item: Record<string, any> } | null;

const collectionFields: Record<string, Field[]> = {
  products: [
    { key: 'title', label: 'Product title', required: true }, { key: 'slug', label: 'URL slug' },
    { key: 'category', label: 'Category', options: ['Engagement Rings', 'Wedding Rings', 'Wedding Bands', 'Gemstone Rings', 'Sapphire Rings', 'Diamond Rings', 'Statement Rings', 'Story Rings', 'Contemporary Rings', 'Collector Rings', 'Pendants', 'Necklaces', 'Earrings', 'Bracelets', 'Men’s Jewellery', 'Anniversary Jewellery', 'High Jewellery', 'Heirloom Redesign', 'Design Inspiration'] },
    { key: 'label', label: 'Public label', options: ['Made to order', 'Customisable', 'Design inspiration', 'One of one', 'One-of-one direction', 'Private commission', 'Pair sourced to brief'] },
    { key: 'sku', label: 'SKU / reference' }, { key: 'price', label: 'Fixed catalogue price', type: 'number', min: 0, step: 1, help: 'This belongs only to the exact listed specification. Custom selections are quoted separately.' },
    { key: 'currency', label: 'Currency', options: ['USD','EUR','GBP','LKR','AUD','CAD','CHF','SGD'] }, { key: 'productStatus', label: 'Stock / production status', options: ['available','low-stock','one-of-one','made-to-order','reserved','sold'] },
    { key: 'quantity', label: 'Available quantity', type: 'number', min: 0 }, { key: 'customizable', label: 'Allow customer customisation', type: 'checkbox' },
    { key: 'image', label: 'Cover image', type: 'media' }, { key: 'gallery', label: 'Product gallery · same jewellery only', type: 'array', help: 'Ordered image URLs for this exact jewellery reference only. The cover image is automatically kept in this gallery; do not mix other designs.' },
    { key: 'description', label: 'Short description', type: 'textarea', required: true }, { key: 'longDescription', label: 'Detailed product story', type: 'textarea' },
    { key: 'gemstone', label: 'Centre gemstone' }, { key: 'species', label: 'Gem species' }, { key: 'carat', label: 'Centre-stone weight / brief' },
    { key: 'origin', label: 'Origin wording' }, { key: 'treatment', label: 'Treatment disclosure' }, { key: 'shape', label: 'Shape' },
    { key: 'cut', label: 'Cut style' }, { key: 'colour', label: 'Colour' }, { key: 'clarity', label: 'Clarity / character' },
    { key: 'certificate', label: 'Certificate / report wording' }, { key: 'labName', label: 'Actual report laboratory' }, { key: 'labReportNumber', label: 'Report number' }, { key: 'labReportUrl', label: 'Official report verification URL' }, { key: 'labReportImage', label: 'Report image / scan', type: 'media', help: 'Only upload the report that belongs to this exact stone or finished piece.' }, { key: 'dimensions', label: 'Dimensions' }, { key: 'metal', label: 'Metal options' },
    { key: 'metalPurity', label: 'Metal purity' }, { key: 'setting', label: 'Setting style' }, { key: 'accentStones', label: 'Accent stones' },
    { key: 'totalAccentWeight', label: 'Total accent weight' }, { key: 'band', label: 'Band / shank style' }, { key: 'ringSize', label: 'Ring size' },
    { key: 'production', label: 'Production estimate' }, { key: 'warranty', label: 'Warranty / resizing' },
    { key: 'metalOptions', label: 'Configurator · metal options', type: 'array' }, { key: 'gemstoneOptions', label: 'Configurator · gemstone options', type: 'array' },
    { key: 'shapeOptions', label: 'Configurator · shape options', type: 'array' }, { key: 'caratOptions', label: 'Configurator · stone size / carat options', type: 'array' },
    { key: 'settingOptions', label: 'Configurator · setting options', type: 'array' }, { key: 'bandOptions', label: 'Configurator · band options', type: 'array' },
    { key: 'ringSizeOptions', label: 'Configurator · ring size options', type: 'array' }, { key: 'engravingAvailable', label: 'Configurator · engraving available', type: 'checkbox' },
    { key: 'customOptions', label: 'Other customisation notes', type: 'array' }, { key: 'featured', label: 'Featured on homepage', type: 'checkbox' },
    { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
  ],
  gems: [
    { key: 'name', label: 'Gemstone profile name', required: true }, { key: 'slug', label: 'URL slug' }, { key: 'sku', label: 'Gemstone reference / SKU' }, { key: 'image', label: 'Image', type: 'media' }, { key: 'gallery', label: 'Stone gallery · same gemstone only', type: 'array', help: 'Ordered image URLs for this exact gemstone only. The primary image is automatically kept as the first gallery image.' },
    { key: 'price', label: 'Fixed loose-stone price', type: 'number', min: 0, step: 1 }, { key: 'currency', label: 'Currency', options: ['USD','EUR','GBP','LKR','AUD','CAD','CHF','SGD'] },
    { key: 'productStatus', label: 'Stone status', options: ['available','low-stock','one-of-one','made-to-order','reserved','sold'] }, { key: 'customizable', label: 'Allow jewellery to be built around this stone', type: 'checkbox' },
    { key: 'species', label: 'Species' }, { key: 'variety', label: 'Variety' }, { key: 'carat', label: 'Carat weight', type: 'number', step: .01 },
    { key: 'caratRange', label: 'Sourcing range' }, { key: 'shape', label: 'Shape' }, { key: 'cut', label: 'Cut style' },
    { key: 'colour', label: 'Colour description' }, { key: 'tone', label: 'Tone' }, { key: 'saturation', label: 'Saturation' },
    { key: 'origin', label: 'Origin wording' }, { key: 'treatment', label: 'Treatment' }, { key: 'dimensions', label: 'Dimensions' },
    { key: 'clarity', label: 'Clarity / characteristics' }, { key: 'phenomenon', label: 'Optical phenomenon' },
    { key: 'certificate', label: 'Certification' }, { key: 'labName', label: 'Actual report laboratory' }, { key: 'labReportNumber', label: 'Report number' }, { key: 'labReportUrl', label: 'Official report verification URL' }, { key: 'labReportImage', label: 'Report image / scan', type: 'media', help: 'Only upload the report that belongs to this exact gemstone.' }, { key: 'availability', label: 'Availability', options: ['Sourcing profile', 'Available', 'Reserved', 'Sold', 'On request'] },
    { key: 'jewelleryTypeOptions', label: 'Configurator · jewellery types', type: 'array' }, { key: 'metalOptions', label: 'Configurator · metals', type: 'array' },
    { key: 'settingOptions', label: 'Configurator · settings', type: 'array' }, { key: 'ringSizeOptions', label: 'Configurator · ring sizes', type: 'array' },
    { key: 'description', label: 'Description', type: 'textarea' }, { key: 'buyingNotes', label: 'Buying notes', type: 'array' },
    { key: 'featured', label: 'Featured', type: 'checkbox' }, { key: 'published', label: 'Published', type: 'checkbox' },
  ],
  journeys: [
    { key: 'title', label: 'Journey title', required: true }, { key: 'tag', label: 'Short tag' }, { key: 'image', label: 'Hero image', type: 'media' },
    { key: 'duration', label: 'Duration' }, { key: 'pickup', label: 'Pickup area' }, { key: 'group', label: 'Group size' },
    { key: 'usd', label: 'Estimated USD', type: 'number', min: 0 }, { key: 'lkr', label: 'Estimated LKR', type: 'number', min: 0 },
    { key: 'summary', label: 'Summary', type: 'textarea' }, { key: 'highlights', label: 'Itinerary highlights', type: 'array' },
    { key: 'included', label: 'Included', type: 'array' }, { key: 'excluded', label: 'Excluded', type: 'array' },
    { key: 'notes', label: 'Important notes', type: 'textarea' }, { key: 'featured', label: 'Featured', type: 'checkbox' },
    { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
  ],
  stories: [
    { key: 'eyebrow', label: 'Eyebrow' }, { key: 'title', label: 'Story title', required: true }, { key: 'image', label: 'Image', type: 'media' },
    { key: 'body', label: 'Story', type: 'textarea' }, { key: 'steps', label: 'Process steps', type: 'array' }, { key: 'published', label: 'Published', type: 'checkbox' },
  ],
  posts: [
    { key: 'title', label: 'Article title', required: true }, { key: 'slug', label: 'URL slug' }, { key: 'category', label: 'Category' },
    { key: 'readTime', label: 'Read time' }, { key: 'image', label: 'Cover image', type: 'media' }, { key: 'excerpt', label: 'Excerpt', type: 'textarea' },
    { key: 'body', label: 'Article paragraphs', type: 'array', help: 'One paragraph per line.' }, { key: 'featured', label: 'Featured', type: 'checkbox' },
    { key: 'published', label: 'Published', type: 'checkbox' },
  ],
  pages: [
    { key: 'title', label: 'Page title', required: true }, { key: 'slug', label: 'Page slug', required: true }, { key: 'hero', label: 'Hero statement', type: 'textarea' },
    { key: 'image', label: 'Hero image', type: 'media' }, { key: 'body', label: 'Page sections', type: 'array' }, { key: 'published', label: 'Published', type: 'checkbox' },
  ],
  certifications: [
    { key: 'name', label: 'Laboratory name', required: true }, { key: 'mark', label: 'Short mark / text wordmark' },
    { key: 'scope', label: 'Scope', options: ['Sri Lanka laboratory','International laboratory'] }, { key: 'country', label: 'Country / region' }, { key: 'city', label: 'City' },
    { key: 'description', label: 'Public description', type: 'textarea' }, { key: 'website', label: 'Official website', required: true }, { key: 'verifyUrl', label: 'Report verification URL' },
    { key: 'address', label: 'Laboratory address' }, { key: 'phone', label: 'Laboratory phone' }, { key: 'email', label: 'Laboratory email' },
    { key: 'image', label: 'Authorized / official laboratory image', type: 'media', help: 'Only use imagery you are allowed to display. Text marks are used when logo permission is not documented.' },
    { key: 'videoUrl', label: 'Official video / channel URL' }, { key: 'note', label: 'Disclosure note', type: 'textarea' },
    { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
  ],
  certificationTopics: [
    { key: 'title', label: 'Topic title', required: true }, { key: 'slug', label: 'URL slug', required: true },
    { key: 'category', label: 'Category', options: ['Report basics','Treatment','Origin','4Cs + 3','Laboratories','Buyer workflow'] },
    { key: 'eyebrow', label: 'Eyebrow / section label' }, { key: 'summary', label: 'Card summary', type: 'textarea', required: true },
    { key: 'body', label: 'Article paragraphs', type: 'array', help: 'One paragraph per line.' }, { key: 'keyPoints', label: 'Key points', type: 'array' },
    { key: 'labIds', label: 'Related laboratory IDs', type: 'array', help: 'Examples: gia, ggtl-sri-lanka, gic-colombo.' },
    { key: 'relatedPath', label: 'Internal related URL' }, { key: 'relatedLabel', label: 'Internal related CTA label' },
    { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
  ],
  reviews: [
    { key: 'platform', label: 'Review platform', required: true }, { key: 'provider', label: 'Sync provider', options: ['manual','google','trustpilot'], help: 'Google and Trustpilot can refresh automatically when API credentials are configured in .env.' },
    { key: 'label', label: 'Public label' }, { key: 'region', label: 'Region / audience' }, { key: 'profileUrl', label: 'Public review profile URL' }, { key: 'externalId', label: 'Provider ID', help: 'Google Place ID or Trustpilot Business Unit ID.' },
    { key: 'rating', label: 'Rating', type: 'number', min: 0, step: .1 }, { key: 'recommendationPercent', label: 'Recommendation % (platforms such as Facebook)', type: 'number', min: 0, step: 1 }, { key: 'reviewCount', label: 'Review count', type: 'number', min: 0 },
    { key: 'badgeText', label: 'Short trust note' }, { key: 'quote', label: 'Review text', type: 'textarea' }, { key: 'customerName', label: 'Customer / display name' },
    { key: 'reviewDate', label: 'Review date / note' }, { key: 'published', label: 'Show on public website', type: 'checkbox', help: 'Publish only reviews or aggregate ratings that can be verified on the linked external profile.' },
  ],
  sources: [
    { key: 'name', label: 'Source / supplier name', required: true }, { key: 'baseUrl', label: 'Base website URL', required: true },
    { key: 'researchFocus', label: 'Research focus', type: 'textarea' }, { key: 'productUrls', label: 'Approved product URLs', type: 'array' },
    { key: 'enabled', label: 'Enabled for private research', type: 'checkbox' },
    { key: 'authorized', label: 'Permission to use supplied media/content confirmed', type: 'checkbox', help: 'Only enable when you have written permission or a supplier agreement.' },
  ],
};

const tabs = [
  ['overview', LayoutDashboard], ['products', PackageOpen], ['gems', Gem], ['journeys', Map], ['stories', FileText],
  ['posts', BookOpen], ['pages', FileText], ['media', Images], ['reviews', Star], ['certifications', ShieldCheck], ['certificationTopics', BookOpen], ['imports', Database], ['sources', RefreshCw],
  ['inquiries', Inbox], ['settings', SettingsIcon],
] as const;

function emptyRecord(collection: string) {
  const base: Record<string, any> = { published: false };
  if (collection === 'sources') return { enabled: true, privateResearchEnabled: true, authorized: false };
  if (collection === 'products') return { ...base, label: 'Made to order', sku: '', price: 0, currency: 'USD', productStatus: 'made-to-order', quantity: 0, customizable: true, engravingAvailable: true, customOptions: [], gallery: [], metalOptions: ['18K Yellow Gold','18K White Gold','18K Rose Gold','Platinum'], gemstoneOptions: [], shapeOptions: ['Oval','Round','Cushion','Pear','Emerald','Radiant'], caratOptions: ['0.75–1.00 ct','1.00–1.50 ct','1.50–2.00 ct','2.00–3.00 ct','3.00 ct+'], settingOptions: ['Original setting','Solitaire','Halo','Hidden halo','Bezel','Three stone'], bandOptions: ['Original band','Plain','Pavé','Knife edge','Tapered'], ringSizeOptions: ['US 5','US 5.5','US 6','US 6.5','US 7','US 7.5','US 8','Custom size'] };
  if (collection === 'gems') return { ...base, price: 0, currency: 'USD', productStatus: 'made-to-order', customizable: true, availability: 'Sourcing profile', gallery: [], buyingNotes: [], jewelleryTypeOptions: ['Engagement ring','Ring','Pendant','Earrings','Bracelet','Loose gemstone only'], metalOptions: ['18K Yellow Gold','18K White Gold','18K Rose Gold','Platinum'], settingOptions: ['Let the studio advise','Solitaire','Halo','Hidden halo','Bezel'], ringSizeOptions: ['US 5','US 5.5','US 6','US 6.5','US 7','US 7.5','US 8','Custom size'] };
  if (collection === 'reviews') return { ...base, provider: 'manual', rating: 0, reviewCount: 0, region: 'Global' };
  if (collection === 'certifications') return { ...base, mark: '', scope: 'International laboratory', sortOrder: 0 };
  if (collection === 'certificationTopics') return { ...base, category: 'Report basics', body: [], keyPoints: [], labIds: [], sortOrder: 0 };
  if (collection === 'journeys') return { ...base, highlights: [], included: [], excluded: [] };
  if (collection === 'posts') return { ...base, body: [] };
  if (collection === 'pages') return { ...base, body: [] };
  if (collection === 'stories') return { ...base, steps: [] };
  return base;
}

export default function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem('luckgem-admin-token') || '');
  const [password, setPassword] = useState('');
  const [data, setData] = useState<Dashboard | null>(null);
  const [tab, setTab] = useState('overview');
  const [status, setStatus] = useState('');
  const [editor, setEditor] = useState<EditorState>(null);
  const [query, setQuery] = useState('');

  async function load(activeToken = token) {
    if (!activeToken) return;
    try {
      const response = await api<Dashboard>('/api/admin/snapshot', { headers: adminHeaders(activeToken) });
      setData(response); setStatus('');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not load the content studio.');
      if (/login|session|unauthor/i.test(String(error))) logout();
    }
  }

  useEffect(() => { load(); }, [token]);

  async function login(event: FormEvent) {
    event.preventDefault(); setStatus('Signing in…');
    try {
      const response = await api<{ token: string }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) });
      localStorage.setItem('luckgem-admin-token', response.token); setToken(response.token); setPassword('');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Login failed.'); }
  }

  async function logout() {
    await api('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    localStorage.removeItem('luckgem-admin-token'); setToken(''); setData(null);
  }

  async function saveRecord(collection: string, item: Record<string, any>) {
    setStatus('Saving changes…');
    const exists = Boolean(item.id && data?.[collection]?.some((entry: any) => entry.id === item.id));
    try {
      await api(`/api/admin/${collection}${exists ? `/${item.id}` : ''}`, {
        method: exists ? 'PUT' : 'POST', headers: adminHeaders(token), body: JSON.stringify(item),
      });
      setEditor(null); await load(); setStatus('Changes saved.');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Save failed.'); }
  }

  async function remove(collection: string, id: string) {
    if (!window.confirm('Delete this record? A backup of the content store is retained by the server.')) return;
    try { await api(`/api/admin/${collection}/${id}`, { method: 'DELETE', headers: adminHeaders(token) }); await load(); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Delete failed.'); }
  }

  const searchable = useMemo(() => {
    const current = Array.isArray(data?.[tab]) ? data![tab] : [];
    const needle = query.trim().toLowerCase();
    if (!needle) return current;
    return current.filter((item: any) => JSON.stringify(item).toLowerCase().includes(needle));
  }, [data, tab, query]);

  if (!token) return (
    <main className="admin-login">
      <form onSubmit={login}>
        <img src="/assets/brand/luckgem-wordmark.webp" alt="LuckGem" />
        <span className="eyebrow">Protected content studio</span><h1>Manage the whole showroom.</h1>
        <p>Edit products, gems, journeys, articles, media, navigation visibility and enquiries from one place.</p>
        <label>Admin password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" autoFocus required /></label>
        <button className="button button-dark" type="submit">Enter content studio</button><small>{status}</small>
      </form>
    </main>
  );

  if (!data) return <main className="state-page"><div className="loading-gem" /><p>{status || 'Loading the content studio…'}</p></main>;

  return (
    <main className="cms-shell">
      <aside className="cms-sidebar">
        <div className="cms-brand"><img src="/assets/brand/luckgem-wordmark.webp" alt="LuckGem" /><span>Content Studio</span></div>
        <nav>{tabs.map(([name, Icon]) => <button key={name} className={tab === name ? 'active' : ''} onClick={() => { setTab(name); setQuery(''); }}><Icon /> <span>{name}</span>{Array.isArray(data[name]) && <b>{data[name].length}</b>}</button>)}</nav>
        <button className="cms-signout" onClick={logout}><LogOut /> Sign out</button>
      </aside>

      <section className="cms-main">
        <header className="cms-topbar">
          <div><span className="eyebrow">LuckGem administration</span><h1>{tab === 'overview' ? 'Control centre' : tab}</h1></div>
          <div className="cms-top-actions">
            {collectionFields[tab] && <button className="button button-dark" onClick={() => setEditor({ collection: tab, item: emptyRecord(tab) })}><Plus /> Add {tab === 'gems' ? 'gem' : tab.replace(/s$/, '')}</button>}
            <a className="icon-button" href="/" target="_blank" rel="noreferrer" title="Open public website"><ExternalLink /></a>
          </div>
        </header>

        {status && <div className="cms-notice"><CheckCircle2 /><span>{status}</span><button onClick={() => setStatus('')}><X /></button></div>}

        {tab === 'overview' && <Overview data={data} onTab={setTab} />}
        {tab === 'settings' && <SettingsPanel settings={data.settings} token={token} onSaved={() => load()} setStatus={setStatus} />}
        {tab === 'media' && <MediaPanel media={data.media || []} token={token} onChanged={() => load()} setStatus={setStatus} />}
        {tab === 'imports' && <ImportsPanel imports={data.imports || []} sources={data.sources || []} token={token} onChanged={() => load()} setStatus={setStatus} />}
        {tab === 'inquiries' && <InquiriesPanel inquiries={data.inquiries || []} token={token} onChanged={() => load()} setStatus={setStatus} />}
        {tab === 'reviews' && <ReviewRefreshBar token={token} onChanged={() => load()} setStatus={setStatus} />}

        {collectionFields[tab] && (
          <section className="cms-content-panel">
            <div className="cms-toolbar"><div className="cms-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${tab}…`} /></div><span>{searchable.length} records</span></div>
            <div className="cms-records">
              {searchable.map((item: any) => <RecordRow key={item.id} item={item} collection={tab} onEdit={() => setEditor({ collection: tab, item })} onDelete={() => remove(tab, item.id)} />)}
              {!searchable.length && <EmptyState title={`No ${tab} found`} text="Create the first record or clear the search filter." />}
            </div>
          </section>
        )}
      </section>

      {editor && <RecordEditor editor={editor} media={data.media || []} onClose={() => setEditor(null)} onSave={saveRecord} />}
    </main>
  );
}

function Overview({ data, onTab }: { data: Dashboard; onTab: (tab: string) => void }) {
  const cards = [
    ['products', data.products?.length || 0, PackageOpen], ['gems', data.gems?.length || 0, Gem],
    ['journeys', data.journeys?.length || 0, Map], ['posts', data.posts?.length || 0, BookOpen],
    ['inquiries', data.inquiries?.filter((item: any) => item.status === 'new').length || 0, Inbox], ['reviews', data.reviews?.filter((item: any) => item.published).length || 0, Star], ['media', data.media?.length || 0, Images],
  ] as const;
  return <>
    <section className="cms-metrics">{cards.map(([name, count, Icon]) => <button key={name} onClick={() => onTab(name)}><Icon /><span>{name}</span><strong>{count}</strong></button>)}</section>
    <section className="cms-overview-grid">
      <article><span className="eyebrow">Feature visibility</span><h2>Public sections</h2>{Object.entries(data.settings?.features || {}).map(([key, value]) => <div className="cms-feature-line" key={key}><span>{key}</span><b className={value ? 'on' : 'off'}>{value ? 'Visible' : 'Hidden'}</b></div>)}<button className="text-link" onClick={() => onTab('settings')}>Change visibility</button></article>
      <article><span className="eyebrow">Editorial library</span><h2>Content health</h2><p>{data.products?.filter((x: any) => x.published).length || 0} published jewellery designs, {data.gems?.filter((x: any) => x.published).length || 0} gemstone profiles and {data.posts?.filter((x: any) => x.published).length || 0} journal articles are currently public.</p><button className="text-link" onClick={() => onTab('products')}>Review catalogue</button></article>
      <article><span className="eyebrow">Research imports</span><h2>Rights-controlled workflow</h2><p>Imported competitor or supplier records remain private until permission and media rights are explicitly confirmed.</p><button className="text-link" onClick={() => onTab('imports')}>Open imports</button></article>
    </section>
  </>;
}

function RecordRow({ item, collection, onEdit, onDelete }: { item: any; collection: string; onEdit: () => void; onDelete: () => void }) {
  const title = item.title || item.name || item.subject || item.id;
  const image = item.image || item.imageUrl;
  return <article className="cms-record-row">
    <div className="cms-record-thumb">{image ? <SmartImage src={image} alt="Record preview" fallbackLabel="Preview unavailable" /> : collection === 'gems' ? <Gem /> : <FileText />}</div>
    <div className="cms-record-copy"><strong>{title}</strong><small>{item.category || item.variety || item.platform || item.tag || item.slug || item.baseUrl || item.id}</small></div>
    {'published' in item && <span className={`cms-status ${item.published ? 'published' : 'draft'}`}>{item.published ? <Eye /> : <EyeOff />}{item.published ? 'Published' : 'Draft'}</span>}
    {collection === 'sources' && <span className={`cms-status ${item.authorized ? 'published' : 'draft'}`}>{item.authorized ? 'Rights confirmed' : 'Private research only'}</span>}
    <div className="cms-row-actions"><button onClick={onEdit}>Edit</button><button className="danger" onClick={onDelete}><Trash2 /></button></div>
  </article>;
}

function RecordEditor({ editor, media, onClose, onSave }: { editor: NonNullable<EditorState>; media: any[]; onClose: () => void; onSave: (collection: string, item: any) => void }) {
  const [item, setItem] = useState<Record<string, any>>(() => structuredClone(editor.item));
  const fields = collectionFields[editor.collection] || [];
  function set(key: string, value: any) { setItem((current) => ({ ...current, [key]: value })); }
  function submit(event: FormEvent) { event.preventDefault(); onSave(editor.collection, item); }
  return <div className="cms-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form className="cms-editor" onSubmit={submit}>
      <header><div><span className="eyebrow">{item.id ? 'Edit record' : 'New record'}</span><h2>{item.title || item.name || `New ${editor.collection.replace(/s$/, '')}`}</h2></div><button type="button" className="icon-button" onClick={onClose}><X /></button></header>
      <div className="cms-editor-fields">
        {fields.map((field) => <FieldControl key={field.key} field={field} value={item[field.key]} media={media} onChange={(value) => set(field.key, value)} />)}
      </div>
      <footer><span>Changes are written to the local content store with automatic backups.</span><div><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button button-dark" type="submit"><Save /> Save changes</button></div></footer>
    </form>
  </div>;
}

function FieldControl({ field, value, media, onChange }: { field: Field; value: any; media: any[]; onChange: (value: any) => void }) {
  if (field.type === 'checkbox') return <label className="cms-toggle"><input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} /><span /><div><strong>{field.label}</strong>{field.help && <small>{field.help}</small>}</div></label>;
  if (field.type === 'array') return <label className="cms-field cms-field-wide"><span>{field.label}</span><textarea rows={5} value={Array.isArray(value) ? value.join('\n') : value || ''} onChange={(event) => onChange(event.target.value.split('\n').map((line) => line.trim()).filter(Boolean))} />{field.help && <small>{field.help}</small>}</label>;
  if (field.type === 'textarea') return <label className="cms-field cms-field-wide"><span>{field.label}</span><textarea rows={5} required={field.required} value={value || ''} onChange={(event) => onChange(event.target.value)} />{field.help && <small>{field.help}</small>}</label>;
  if (field.type === 'select' || field.options) return <label className="cms-field"><span>{field.label}</span><select value={value || ''} onChange={(event) => onChange(event.target.value)}><option value="">Choose…</option>{field.options?.map((option) => <option key={option}>{option}</option>)}</select>{field.help && <small>{field.help}</small>}</label>;
  if (field.type === 'media') return <label className="cms-field cms-field-wide"><span>{field.label}</span><div className="cms-media-input"><input value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder="/assets/... or /uploads/..." /><select value="" onChange={(event) => event.target.value && onChange(event.target.value)}><option value="">Choose from media library…</option>{media.map((asset) => <option value={asset.url} key={asset.id}>{asset.title || asset.filename}</option>)}</select></div>{value && <SmartImage src={value} alt="Preview" fallbackLabel="Image unavailable" wrapperClassName="cms-field-preview" fit="contain" />}</label>;
  return <label className="cms-field"><span>{field.label}</span><input type={field.type === 'number' ? 'number' : 'text'} min={field.min} step={field.step} required={field.required} value={value ?? ''} onChange={(event) => onChange(field.type === 'number' ? Number(event.target.value) : event.target.value)} />{field.help && <small>{field.help}</small>}</label>;
}

function SettingsPanel({ settings, token, onSaved, setStatus }: { settings: any; token: string; onSaved: () => void; setStatus: (value: string) => void }) {
  const [form, setForm] = useState(() => structuredClone(settings));
  const [password, setPassword] = useState('');
  const [testingMail, setTestingMail] = useState(false);
  const [testingGroq, setTestingGroq] = useState(false);
  const [auroraStatus, setAuroraStatus] = useState<{ provider: string; configured: boolean; model: string | null } | null>(null);
  useEffect(() => {
    api<{ provider: string; configured: boolean; model: string | null }>('/api/aurora/status').then(setAuroraStatus).catch(() => setAuroraStatus({ provider: 'unavailable', configured: false, model: null }));
  }, []);
  function set(key: string, value: any) { setForm((current: any) => ({ ...current, [key]: value })); }
  function setFeature(key: string, value: boolean) { setForm((current: any) => ({ ...current, features: { ...current.features, [key]: value } })); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setStatus('Saving website settings…');
    try { await api('/api/admin/settings', { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify({ ...form, ...(password ? { newAdminPassword: password } : {}) }) }); setPassword(''); onSaved(); setStatus('Website settings saved.'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Settings could not be saved.'); }
  }
  async function testGroq() {
    setTestingGroq(true); setStatus('Testing Groq connection…');
    try {
      const result = await api<{ model: string }>('/api/admin/aurora/test', { method: 'POST', headers: adminHeaders(token) });
      setStatus(`Groq connected. Aurora model: ${result.model}.`);
      setAuroraStatus({ provider: 'groq', configured: true, model: result.model });
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Groq connection test failed.'); }
    finally { setTestingGroq(false); }
  }
  async function testEmail() {
    setTestingMail(true); setStatus('Testing enquiry email delivery…');
    try {
      const result = await api<{ to: string }>('/api/admin/email/test', { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ to: form.inquiryEmail || form.email }) });
      setStatus(`Test email sent to ${result.to}.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Email test failed.'); }
    finally { setTestingMail(false); }
  }
  return <form className="cms-settings" onSubmit={submit}>
    <section><div className="cms-section-title"><span className="eyebrow">Feature switches</span><h2>Show or hide whole sections</h2><p>Navigation, routes and homepage modules disappear together when disabled.</p></div><div className="cms-feature-toggles">{Object.entries(form.features || {}).map(([key, value]) => <label className="cms-toggle" key={key}><input type="checkbox" checked={Boolean(value)} onChange={(event) => setFeature(key, event.target.checked)} /><span /><div><strong>{key}</strong><small>{value ? 'Visible on the public website' : 'Hidden from the public website'}</small></div></label>)}</div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Aurora AI</span><h2>Groq connection</h2><p>The Groq API key stays server-side in <code>.env</code>. Aurora never exposes it to the browser.</p></div><div className="cms-inline-action"><span className={`cms-badge ${auroraStatus?.configured ? 'ok' : ''}`}>{auroraStatus?.configured ? 'Groq configured' : 'Local fallback active'}</span><button className="button" type="button" onClick={testGroq} disabled={testingGroq}><RefreshCw /> {testingGroq ? 'Testing…' : 'Test Groq'}</button><small>{auroraStatus?.configured ? `Model: ${auroraStatus.model}` : 'Add GROQ_API_KEY to .env and restart the API server.'}</small></div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Brand and hero</span><h2>First impression</h2></div><div className="cms-editor-fields">{[
      ['brandName','Brand name'],['tagline','Tagline'],['announcement','Announcement bar'],['heroEyebrow','Hero eyebrow'],['heroTitle','Hero main word'],['heroOutline','Hero outlined word'],['heroIntro','Hero introduction'],['heroVideo','Hero video URL'],['heroPoster','Hero poster image'],['heroPrimaryLabel','Primary button label'],['heroSecondaryLabel','Secondary button label'],['auroraName','Aurora assistant name'],['auroraWelcome','Aurora welcome message']
    ].map(([key,label]) => <label className={`cms-field ${['heroIntro'].includes(key) ? 'cms-field-wide' : ''}`} key={key}><span>{label}</span>{key === 'heroIntro' ? <textarea rows={4} value={form[key] || ''} onChange={(event) => set(key,event.target.value)} /> : <input value={form[key] || ''} onChange={(event) => set(key,event.target.value)} />}</label>)}</div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Contact and conversion</span><h2>Where enquiries go</h2><p>Every enquiry is saved in Admin first. SMTP delivery is configured securely in <code>.env</code>; this screen controls the public and reply addresses.</p></div><div className="cms-editor-fields">{[['whatsappNumber','WhatsApp number'],['phone','Public phone'],['email','Public email'],['inquiryEmail','Enquiry recipient email'],['instagram','Instagram URL'],['facebook','Facebook URL'],['address','Street address'],['googleMapsUrl','Google Maps URL'],['businessHours','Public opening hours'],['usdToLkr','USD to LKR rate']].map(([key,label]) => <label className="cms-field" key={key}><span>{label}</span><input type={key === 'usdToLkr' ? 'number' : 'text'} value={form[key] || ''} onChange={(event) => set(key,key === 'usdToLkr' ? Number(event.target.value) : event.target.value)} /></label>)}</div><div className="cms-inline-action"><button className="button" type="button" onClick={testEmail} disabled={testingMail}><Mail /> {testingMail ? 'Testing…' : 'Send test enquiry email'}</button><small>Requires SMTP_HOST, SMTP_USER and SMTP_PASS in the server .env file.</small></div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Footer and SEO</span><h2>Search and closing message</h2></div><div className="cms-editor-fields">{[['footerHeadline','Footer headline'],['footerText','Footer text'],['digitalPartnerName','Digital partner name'],['digitalPartnerUrl','Digital partner URL'],['seoTitle','SEO title'],['seoDescription','SEO description']].map(([key,label]) => <label className={`cms-field ${['footerText','seoDescription'].includes(key) ? 'cms-field-wide' : ''}`} key={key}><span>{label}</span>{['footerText','seoDescription'].includes(key) ? <textarea rows={4} value={form[key] || ''} onChange={(event) => set(key,event.target.value)} /> : <input value={form[key] || ''} onChange={(event) => set(key,event.target.value)} />}</label>)}</div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Security</span><h2>Change admin password</h2></div><label className="cms-field"><span>New password</span><input type="password" minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Leave blank to keep current password" /><small>Use at least 10 characters.</small></label></section>
    <div className="cms-savebar"><span>Save to update the public API immediately.</span><button className="button button-dark" type="submit"><Save /> Save all settings</button></div>
  </form>;
}

function MediaPanel({ media, token, onChanged, setStatus }: { media: any[]; token: string; onChanged: () => void; setStatus: (value: string) => void }) {
  const [file, setFile] = useState<File | null>(null); const [title, setTitle] = useState(''); const [alt, setAlt] = useState('');
  async function upload(event: FormEvent) {
    event.preventDefault(); if (!file) return;
    const form = new FormData(); form.append('file', file); form.append('title', title); form.append('alt', alt); setStatus('Uploading media…');
    try { await api('/api/admin/media', { method: 'POST', headers: adminHeaders(token), body: form }); setFile(null); setTitle(''); setAlt(''); onChanged(); setStatus('Media uploaded.'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Upload failed.'); }
  }
  async function remove(id: string) { if (!confirm('Delete this uploaded media file?')) return; await api(`/api/admin/media/${id}`, { method: 'DELETE', headers: adminHeaders(token) }); onChanged(); }
  return <section className="cms-media-panel">
    <form className="cms-upload" onSubmit={upload}><div><span className="eyebrow">Media library</span><h2>Upload images and short videos</h2><p>JPG, PNG, WebP, GIF, MP4 and WebM. Images are automatically oriented, constrained to 2400px and optimized to WebP; maximum upload size is 30 MB.</p></div><label><Upload /><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={(event) => setFile(event.target.files?.[0] || null)} required /><span>{file?.name || 'Choose a file'}</span></label><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Media title" /><input value={alt} onChange={(event) => setAlt(event.target.value)} placeholder="Accessible alt text" /><button className="button button-dark" type="submit">Upload</button></form>
    <div className="cms-media-grid">{media.map((asset) => <article key={asset.id}>{asset.type === 'video' ? <video src={asset.url} muted /> : <SmartImage src={asset.url} alt={asset.alt || asset.title} fallbackLabel="Media unavailable" fit="contain" />}<div><strong>{asset.title}</strong><small>{asset.url}</small><div><button title="Copy URL" onClick={() => navigator.clipboard.writeText(asset.url)}><Copy /></button><button className="danger" onClick={() => remove(asset.id)}><Trash2 /></button></div></div></article>)}</div>
  </section>;
}

function ImportsPanel({ imports, sources, token, onChanged, setStatus }: { imports: any[]; sources: any[]; token: string; onChanged: () => void; setStatus: (value: string) => void }) {
  const [url, setUrl] = useState(''); const [limit, setLimit] = useState(20); const [sourceFilter, setSourceFilter] = useState('all'); const [decisionFilter, setDecisionFilter] = useState('all');
  async function importUrl() { if (!url.trim()) return; setStatus('Reading the product page…'); try { await api('/api/admin/imports/url', { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ url }) }); setUrl(''); onChanged(); setStatus('Private research record imported.'); } catch (error) { setStatus(error instanceof Error ? error.message : 'Import failed.'); } }
  async function sync() { setStatus('Checking private competitor research feeds…'); try { const result = await api<any>('/api/admin/imports/sync', { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ perSource: limit, sourceId: sourceFilter === 'all' ? '' : sourceFilter }) }); onChanged(); setStatus(`Research batch complete: ${result.imported || 0} records imported or refreshed. Run another batch to continue through larger catalogues.`); } catch (error) { setStatus(error instanceof Error ? error.message : 'Sync failed.'); } }
  async function patch(id: string, values: any) { await api(`/api/admin/imports/${id}`, { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify(values) }); onChanged(); }
  async function convert(item: any) { try { await api(`/api/admin/imports/${item.id}/create-luckgem-version`, { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ title: item.title, mediaRights: item.mediaRights }) }); onChanged(); setStatus('A private LuckGem product draft was created. Review it before publishing.'); } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not create a draft.'); } }
  const visibleImports = imports.filter((item: any) => (sourceFilter === 'all' || item.sourceId === sourceFilter) && (decisionFilter === 'all' || (item.reviewDecision || 'unreviewed') === decisionFilter));
  return <section className="cms-imports">
    <div className="cms-import-toolbar"><div><span className="eyebrow">Private research importer</span><h2>Extract technical product data</h2><p>Public competitor product pages can be catalogued here for private design research. Source media remains reference-only unless documented rights are added.</p></div><div className="cms-import-controls"><input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="Paste a configured product URL" /><button className="button button-dark" onClick={importUrl}>Import URL</button><label>Per source<input type="number" min="1" max="100" value={limit} onChange={(event) => setLimit(Number(event.target.value))} /></label><button className="button" onClick={sync}><RefreshCw /> Sync next catalogue batch</button></div></div>
    <div className="cms-warning"><ShieldCheck /><div><strong>Private reference library — not a publication licence.</strong><p>Shortlisting a competitor design only marks it for internal creative review. Creating a public Luck Gem product still requires original/licensed media and rights-cleared content.</p></div></div>
    <div className="cms-import-controls"><label>Source<select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)}><option value="all">All sources</option>{sources.map((source: any) => <option key={source.id} value={source.id}>{source.name}</option>)}</select></label><label>Decision<select value={decisionFilter} onChange={(event) => setDecisionFilter(event.target.value)}><option value="all">All decisions</option><option value="unreviewed">Unreviewed</option><option value="shortlist">Shortlisted</option><option value="reject">Rejected</option></select></label><strong>{visibleImports.length} shown / {imports.length} imported</strong></div>
    <div className="cms-import-grid">{visibleImports.map((item) => <article key={item.id}><div className="cms-import-image">{item.imageUrl ? <SmartImage src={item.imageUrl} alt={item.title} fallbackLabel="Source image unavailable" /> : <Database />}</div><div className="cms-import-copy"><span>{item.sourceName}</span><h3>{item.title}</h3><p>{item.specs?.gemstone || 'Jewellery'} · {item.specs?.carat || 'Weight not parsed'} · {item.specs?.metal || 'Metal not parsed'}</p><dl><div><dt>Shape</dt><dd>{item.specs?.shape || '—'}</dd></div><div><dt>Treatment</dt><dd>{item.specs?.treatment || '—'}</dd></div><div><dt>Dimensions</dt><dd>{item.specs?.dimensions || '—'}</dd></div><div><dt>SKU</dt><dd>{item.sku || '—'}</dd></div></dl><a href={item.sourceUrl} target="_blank" rel="noreferrer">Open private source page <ExternalLink /></a><label>Review decision<select value={item.reviewDecision || 'unreviewed'} onChange={(event) => patch(item.id, { reviewDecision: event.target.value })}><option value="unreviewed">Unreviewed</option><option value="shortlist">Shortlist for Luck Gem concept</option><option value="reject">Reject</option></select></label><label>Media rights<select value={item.mediaRights || 'permission-required'} onChange={(event) => patch(item.id, { mediaRights: event.target.value, rightsConfirmed: false })}><option value="internal-reference">Internal reference only</option><option value="permission-required">Permission required</option><option value="client-owned">Client-owned</option><option value="licensed">Licensed</option><option value="supplier-approved">Supplier-approved</option><option value="original-photography">Original photography</option><option value="original-render">Original render</option></select></label><label className="cms-check"><input type="checkbox" checked={Boolean(item.rightsConfirmed)} onChange={(event) => patch(item.id, { rightsConfirmed: event.target.checked })} /> I confirm the stated rights are documented</label><button className="button button-dark" disabled={item.reviewDecision !== 'shortlist' || !item.rightsConfirmed || ['permission-required','internal-reference'].includes(item.mediaRights)} onClick={() => convert(item)}>Create rights-cleared LuckGem draft</button></div></article>)}</div>
    {!imports.length && <EmptyState title="No private imports yet" text="Paste a configured product URL above, or run a competitor catalogue sync. Imported references remain private until reviewed." />}
  </section>;
}

function ReviewRefreshBar({ token, onChanged, setStatus }: { token: string; onChanged: () => void; setStatus: (value: string) => void }) {
  const [busy, setBusy] = useState(false);
  async function refresh() {
    setBusy(true); setStatus('Refreshing connected Google and Trustpilot ratings…');
    try {
      const result = await api<any>('/api/admin/reviews/refresh', { method: 'POST', headers: adminHeaders(token), body: '{}' });
      onChanged();
      const ok = (result.results || []).filter((item: any) => item.ok).length;
      const failed = (result.results || []).filter((item: any) => !item.ok).length;
      setStatus(`Review refresh finished: ${ok} updated${failed ? `, ${failed} need credentials or attention` : ''}.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Review refresh failed.'); }
    finally { setBusy(false); }
  }
  return <section className="cms-review-connect"><div><span className="eyebrow">External review connections</span><h2>Google, Trustpilot and regional platforms</h2><p>Google and Trustpilot can sync ratings through their official APIs. Other platforms can be entered as linked, manually maintained review profiles until an approved API or widget is configured.</p></div><button className="button button-dark" onClick={refresh} disabled={busy}><RefreshCw /> {busy ? 'Refreshing…' : 'Refresh connected ratings'}</button></section>;
}

function InquiriesPanel({ inquiries, token, onChanged, setStatus }: { inquiries: any[]; token: string; onChanged: () => void; setStatus: (value: string) => void }) {
  async function update(id: string, status: string) {
    try { await api(`/api/admin/inquiries/${id}`, { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify({ status }) }); onChanged(); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Could not update enquiry.'); }
  }
  return <section className="cms-inquiries">{inquiries.map((item) => <InquiryCard key={item.id} item={item} token={token} onChanged={onChanged} setStatus={setStatus} onStatus={update} />)}{!inquiries.length && <EmptyState title="No enquiries yet" text="Website enquiries and customer customisation selections will appear here. The Admin inbox remains the source of truth even if email delivery is temporarily unavailable." />}</section>;
}

function InquiryCard({ item, token, onChanged, setStatus, onStatus }: { item: any; token: string; onChanged: () => void; setStatus: (value: string) => void; onStatus: (id: string, status: string) => void }) {
  const [amount, setAmount] = useState(item.quote?.amount || '');
  const [currency, setCurrency] = useState(item.quote?.currency || item.currency || 'USD');
  const [validUntil, setValidUntil] = useState(item.quote?.validUntil || '');
  const [production, setProduction] = useState(item.quote?.production || '6–8 weeks after approval');
  const [deposit, setDeposit] = useState(item.quote?.deposit || '50% to begin production');
  const [notes, setNotes] = useState(item.quote?.notes || '');
  const [quoteItems, setQuoteItems] = useState((item.quote?.items || []).map((entry: any) => `${entry.label} | ${entry.amount}`).join('\n'));
  const [sending, setSending] = useState(false);
  const config = Object.entries(item.configuration || {}).filter(([, value]) => value !== '' && value != null);
  async function sendQuote() {
    type QuoteLineItem = { label: string; amount: number };
    const items: QuoteLineItem[] = quoteItems
      .split('\n')
      .map((line: string) => line.trim())
      .filter((line: string) => line.length > 0)
      .map((line: string): QuoteLineItem => {
        const split = line.lastIndexOf('|');
        if (split <= 0) return { label: line, amount: 0 };
        const label = line.slice(0, split).trim();
        const parsedAmount = Number(line.slice(split + 1).trim());
        return { label, amount: Number.isFinite(parsedAmount) ? parsedAmount : 0 };
      })
      .filter((entry: QuoteLineItem) => entry.label.length > 0);
    const itemTotal = items.reduce((sum: number, entry: QuoteLineItem) => sum + entry.amount, 0);
    const finalAmount = Number(amount) || itemTotal;
    if (!finalAmount) return setStatus('Add a quotation total or quote components before sending.');
    if (!item.email) return setStatus('This enquiry has no customer email address. Add/contact the customer before sending a quote.');
    setSending(true); setStatus(`Preparing quote ${item.id}…`);
    try {
      const result = await api<any>(`/api/admin/inquiries/${item.id}/quote`, { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ amount: finalAmount, items, currency, validUntil, production, deposit, notes }) });
      onChanged();
      setStatus(result.mail?.delivered ? `Quotation emailed to ${item.email}.` : `Quote saved in Admin, but email was not sent: ${result.mail?.reason || 'SMTP not configured'}.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not prepare the quotation.'); }
    finally { setSending(false); }
  }
  return <article className="cms-inquiry-card">
    <header><div><strong>{item.name || 'Unnamed enquiry'}</strong><small>{item.id} · {new Date(item.createdAt).toLocaleString()}</small></div><select value={item.status || 'new'} onChange={(event) => onStatus(item.id, event.target.value)}><option value="new">New</option><option value="reviewing">Reviewing</option><option value="stone-sourcing">Stone sourcing</option><option value="quote-ready">Quote ready</option><option value="quote-sent">Quote sent</option><option value="accepted">Accepted</option><option value="deposit-paid">Deposit paid</option><option value="cad">CAD</option><option value="cad-approved">CAD approved</option><option value="production">Production</option><option value="setting">Setting</option><option value="qc">QC</option><option value="ready">Ready</option><option value="shipped">Shipped</option><option value="complete">Complete</option><option value="closed">Closed</option></select></header>
    <div className="cms-inquiry-title"><span>{item.requestedAction || item.type}</span><h3>{item.subject}</h3><p>{item.message || 'No additional message.'}</p></div>
    <div className="cms-inquiry-contact"><span><small>Email</small><strong>{item.email || '—'}</strong></span><span><small>Phone</small><strong>{item.phone || '—'}</strong></span><span><small>Item</small><strong>{item.itemId || 'General'}</strong></span><span><small>Email delivery</small><strong>{item.mailStatus || 'unknown'}</strong></span></div>
    {config.length > 0 && <div className="cms-inquiry-config">{config.map(([key, value]) => <span key={key}><small>{key}</small><strong>{String(value)}</strong></span>)}</div>}
    {item.sourcePrice ? <p className="cms-original-price">Listed specification at enquiry: <strong>{item.currency || 'USD'} {Number(item.sourcePrice).toLocaleString()}</strong>. Custom quotation remains separate.</p> : null}
    <section className="cms-quote-builder"><div><span className="eyebrow">Studio quotation</span><h4>{item.quote ? 'Update or resend the quotation' : 'Assemble a quotation'}</h4></div><div className="cms-quote-fields"><label><span>Amount</span><input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label><span>Currency</span><select value={currency} onChange={(event) => setCurrency(event.target.value)}>{['USD','EUR','GBP','LKR','AUD','CAD','CHF','SGD'].map((value) => <option key={value}>{value}</option>)}</select></label><label><span>Valid until</span><input type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} /></label><label><span>Production</span><input value={production} onChange={(event) => setProduction(event.target.value)} /></label><label><span>Deposit</span><input value={deposit} onChange={(event) => setDeposit(event.target.value)} /></label><label className="wide"><span>Quote components · one per line: description | amount</span><textarea rows={4} value={quoteItems} onChange={(event) => setQuoteItems(event.target.value)} placeholder="Centre sapphire | 1650\nPlatinum setting | 980\nCAD / custom design | 180" /></label><label className="wide"><span>Quote notes / inclusions</span><textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Stone, metal, CAD, accents, certification, delivery…" /></label></div><button className="button button-dark" onClick={sendQuote} disabled={sending}><Mail /> {sending ? 'Sending…' : item.quote ? 'Save & email updated quote' : 'Save & email quote'}</button>{item.quoteMailStatus && <small>Last quote email: {item.quoteMailStatus}{item.quoteMailDetail ? ` · ${item.quoteMailDetail}` : ''}</small>}</section>
  </article>;
}

function EmptyState({ title, text }: { title: string; text: string }) { return <div className="cms-empty"><BarChart3 /><h3>{title}</h3><p>{text}</p></div>; }
