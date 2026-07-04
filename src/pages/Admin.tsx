import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  BarChart3, BookOpen, CheckCircle2, Database, FileText, Gem, Images, Inbox, LayoutDashboard,
  LogOut, Map, PackageOpen, Plus, RefreshCw, Save, Search, Settings as SettingsIcon, ShieldCheck,
  Trash2, Upload, X, ExternalLink, Copy, Eye, EyeOff
} from 'lucide-react';
import { api, adminHeaders } from '../lib/api';

type Dashboard = Record<string, any>;
type FieldType = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'array' | 'media';
type Field = { key: string; label: string; type?: FieldType; options?: string[]; help?: string; required?: boolean; min?: number; step?: number };
type EditorState = { collection: string; item: Record<string, any> } | null;

const collectionFields: Record<string, Field[]> = {
  products: [
    { key: 'title', label: 'Product title', required: true }, { key: 'slug', label: 'URL slug' },
    { key: 'category', label: 'Category', options: ['Engagement Rings', 'Wedding Bands', 'Gemstone Rings', 'Pendants', 'Earrings', 'Men’s Jewellery', 'Anniversary Jewellery', 'Heirloom Redesign', 'Design Inspiration'] },
    { key: 'label', label: 'Public label', options: ['Made to order', 'Customisable', 'Design inspiration', 'One of one'] },
    { key: 'image', label: 'Cover image', type: 'media' }, { key: 'gallery', label: 'Gallery image URLs', type: 'array', help: 'One image URL per line.' },
    { key: 'description', label: 'Short description', type: 'textarea', required: true }, { key: 'longDescription', label: 'Detailed product story', type: 'textarea' },
    { key: 'gemstone', label: 'Centre gemstone' }, { key: 'species', label: 'Gem species' }, { key: 'carat', label: 'Centre-stone weight / brief' },
    { key: 'origin', label: 'Origin wording' }, { key: 'treatment', label: 'Treatment disclosure' }, { key: 'shape', label: 'Shape' },
    { key: 'cut', label: 'Cut style' }, { key: 'colour', label: 'Colour' }, { key: 'clarity', label: 'Clarity / character' },
    { key: 'certificate', label: 'Certificate / report wording' }, { key: 'dimensions', label: 'Dimensions' }, { key: 'metal', label: 'Metal options' },
    { key: 'metalPurity', label: 'Metal purity' }, { key: 'setting', label: 'Setting style' }, { key: 'accentStones', label: 'Accent stones' },
    { key: 'totalAccentWeight', label: 'Total accent weight' }, { key: 'band', label: 'Band / shank style' }, { key: 'ringSize', label: 'Ring size' },
    { key: 'production', label: 'Production estimate' }, { key: 'warranty', label: 'Warranty / resizing' },
    { key: 'customOptions', label: 'Customisation options', type: 'array' }, { key: 'featured', label: 'Featured on homepage', type: 'checkbox' },
    { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
  ],
  gems: [
    { key: 'name', label: 'Gemstone profile name', required: true }, { key: 'image', label: 'Image', type: 'media' },
    { key: 'species', label: 'Species' }, { key: 'variety', label: 'Variety' }, { key: 'carat', label: 'Carat weight', type: 'number', step: .01 },
    { key: 'caratRange', label: 'Sourcing range' }, { key: 'shape', label: 'Shape' }, { key: 'cut', label: 'Cut style' },
    { key: 'colour', label: 'Colour description' }, { key: 'tone', label: 'Tone' }, { key: 'saturation', label: 'Saturation' },
    { key: 'origin', label: 'Origin wording' }, { key: 'treatment', label: 'Treatment' }, { key: 'dimensions', label: 'Dimensions' },
    { key: 'clarity', label: 'Clarity / characteristics' }, { key: 'phenomenon', label: 'Optical phenomenon' },
    { key: 'certificate', label: 'Certification' }, { key: 'availability', label: 'Availability', options: ['Sourcing profile', 'Available', 'Reserved', 'Sold', 'On request'] },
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
  sources: [
    { key: 'name', label: 'Source / supplier name', required: true }, { key: 'baseUrl', label: 'Base website URL', required: true },
    { key: 'researchFocus', label: 'Research focus', type: 'textarea' }, { key: 'productUrls', label: 'Approved product URLs', type: 'array' },
    { key: 'enabled', label: 'Enabled for private research', type: 'checkbox' },
    { key: 'authorized', label: 'Permission to use supplied media/content confirmed', type: 'checkbox', help: 'Only enable when you have written permission or a supplier agreement.' },
  ],
};

const tabs = [
  ['overview', LayoutDashboard], ['products', PackageOpen], ['gems', Gem], ['journeys', Map], ['stories', FileText],
  ['posts', BookOpen], ['pages', FileText], ['media', Images], ['imports', Database], ['sources', RefreshCw],
  ['inquiries', Inbox], ['settings', SettingsIcon],
] as const;

function emptyRecord(collection: string) {
  const base: Record<string, any> = { published: false };
  if (collection === 'sources') return { enabled: true, authorized: false };
  if (collection === 'products') return { ...base, label: 'Made to order', customOptions: [], gallery: [] };
  if (collection === 'gems') return { ...base, availability: 'Sourcing profile', buyingNotes: [] };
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
        <img src="/assets/logo-light-cropped.png" alt="LuckGem" />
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
        <div className="cms-brand"><img src="/assets/logo-dark-cropped.png" alt="LuckGem" /><span>Content Studio</span></div>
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
    ['inquiries', data.inquiries?.filter((item: any) => item.status === 'new').length || 0, Inbox], ['media', data.media?.length || 0, Images],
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
    <div className="cms-record-thumb">{image ? <img src={image} alt="" /> : collection === 'gems' ? <Gem /> : <FileText />}</div>
    <div className="cms-record-copy"><strong>{title}</strong><small>{item.category || item.variety || item.tag || item.slug || item.baseUrl || item.id}</small></div>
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
  if (field.type === 'media') return <label className="cms-field cms-field-wide"><span>{field.label}</span><div className="cms-media-input"><input value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder="/assets/... or /uploads/..." /><select value="" onChange={(event) => event.target.value && onChange(event.target.value)}><option value="">Choose from media library…</option>{media.map((asset) => <option value={asset.url} key={asset.id}>{asset.title || asset.filename}</option>)}</select></div>{value && <img className="cms-field-preview" src={value} alt="Preview" />}</label>;
  return <label className="cms-field"><span>{field.label}</span><input type={field.type === 'number' ? 'number' : 'text'} min={field.min} step={field.step} required={field.required} value={value ?? ''} onChange={(event) => onChange(field.type === 'number' ? Number(event.target.value) : event.target.value)} />{field.help && <small>{field.help}</small>}</label>;
}

function SettingsPanel({ settings, token, onSaved, setStatus }: { settings: any; token: string; onSaved: () => void; setStatus: (value: string) => void }) {
  const [form, setForm] = useState(() => structuredClone(settings));
  const [password, setPassword] = useState('');
  function set(key: string, value: any) { setForm((current: any) => ({ ...current, [key]: value })); }
  function setFeature(key: string, value: boolean) { setForm((current: any) => ({ ...current, features: { ...current.features, [key]: value } })); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setStatus('Saving website settings…');
    try { await api('/api/admin/settings', { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify({ ...form, ...(password ? { newAdminPassword: password } : {}) }) }); setPassword(''); onSaved(); setStatus('Website settings saved.'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Settings could not be saved.'); }
  }
  return <form className="cms-settings" onSubmit={submit}>
    <section><div className="cms-section-title"><span className="eyebrow">Feature switches</span><h2>Show or hide whole sections</h2><p>Journey navigation, routes and homepage modules disappear together when disabled.</p></div><div className="cms-feature-toggles">{Object.entries(form.features || {}).map(([key, value]) => <label className="cms-toggle" key={key}><input type="checkbox" checked={Boolean(value)} onChange={(event) => setFeature(key, event.target.checked)} /><span /><div><strong>{key}</strong><small>{value ? 'Visible on the public website' : 'Hidden from the public website'}</small></div></label>)}</div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Brand and hero</span><h2>First impression</h2></div><div className="cms-editor-fields">{[
      ['brandName','Brand name'],['tagline','Tagline'],['announcement','Announcement bar'],['heroEyebrow','Hero eyebrow'],['heroTitle','Hero main word'],['heroOutline','Hero outlined word'],['heroIntro','Hero introduction'],['heroVideo','Hero video URL'],['heroPoster','Hero poster image'],['heroPrimaryLabel','Primary button label'],['heroSecondaryLabel','Secondary button label']
    ].map(([key,label]) => <label className={`cms-field ${['heroIntro'].includes(key) ? 'cms-field-wide' : ''}`} key={key}><span>{label}</span>{key === 'heroIntro' ? <textarea rows={4} value={form[key] || ''} onChange={(event) => set(key,event.target.value)} /> : <input value={form[key] || ''} onChange={(event) => set(key,event.target.value)} />}</label>)}</div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Contact and conversion</span><h2>Where enquiries go</h2></div><div className="cms-editor-fields">{[['whatsappNumber','WhatsApp number'],['email','Email'],['instagram','Instagram URL'],['address','Address / region'],['usdToLkr','USD to LKR rate']].map(([key,label]) => <label className="cms-field" key={key}><span>{label}</span><input type={key === 'usdToLkr' ? 'number' : 'text'} value={form[key] || ''} onChange={(event) => set(key,key === 'usdToLkr' ? Number(event.target.value) : event.target.value)} /></label>)}</div></section>
    <section><div className="cms-section-title"><span className="eyebrow">Footer and SEO</span><h2>Search and closing message</h2></div><div className="cms-editor-fields">{[['footerHeadline','Footer headline'],['footerText','Footer text'],['seoTitle','SEO title'],['seoDescription','SEO description']].map(([key,label]) => <label className={`cms-field ${['footerText','seoDescription'].includes(key) ? 'cms-field-wide' : ''}`} key={key}><span>{label}</span>{['footerText','seoDescription'].includes(key) ? <textarea rows={4} value={form[key] || ''} onChange={(event) => set(key,event.target.value)} /> : <input value={form[key] || ''} onChange={(event) => set(key,event.target.value)} />}</label>)}</div></section>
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
    <form className="cms-upload" onSubmit={upload}><div><span className="eyebrow">Media library</span><h2>Upload images and short videos</h2><p>JPG, PNG, WebP, GIF, MP4 and WebM. Maximum 30 MB per file.</p></div><label><Upload /><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={(event) => setFile(event.target.files?.[0] || null)} required /><span>{file?.name || 'Choose a file'}</span></label><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Media title" /><input value={alt} onChange={(event) => setAlt(event.target.value)} placeholder="Accessible alt text" /><button className="button button-dark" type="submit">Upload</button></form>
    <div className="cms-media-grid">{media.map((asset) => <article key={asset.id}>{asset.type === 'video' ? <video src={asset.url} muted /> : <img src={asset.url} alt={asset.alt || asset.title} />}<div><strong>{asset.title}</strong><small>{asset.url}</small><div><button title="Copy URL" onClick={() => navigator.clipboard.writeText(asset.url)}><Copy /></button><button className="danger" onClick={() => remove(asset.id)}><Trash2 /></button></div></div></article>)}</div>
  </section>;
}

function ImportsPanel({ imports, sources, token, onChanged, setStatus }: { imports: any[]; sources: any[]; token: string; onChanged: () => void; setStatus: (value: string) => void }) {
  const [url, setUrl] = useState(''); const [limit, setLimit] = useState(3);
  async function importUrl() { if (!url.trim()) return; setStatus('Reading the product page…'); try { await api('/api/admin/imports/url', { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ url }) }); setUrl(''); onChanged(); setStatus('Private research record imported.'); } catch (error) { setStatus(error instanceof Error ? error.message : 'Import failed.'); } }
  async function sync() { setStatus('Checking authorised source lists…'); try { const result = await api<any>('/api/admin/imports/sync', { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ perSource: limit }) }); onChanged(); setStatus(`Sync complete: ${result.imported || 0} records imported.`); } catch (error) { setStatus(error instanceof Error ? error.message : 'Sync failed.'); } }
  async function patch(id: string, values: any) { await api(`/api/admin/imports/${id}`, { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify(values) }); onChanged(); }
  async function convert(item: any) { try { await api(`/api/admin/imports/${item.id}/create-luckgem-version`, { method: 'POST', headers: adminHeaders(token), body: JSON.stringify({ title: item.title, mediaRights: item.mediaRights }) }); onChanged(); setStatus('A private LuckGem product draft was created. Review it before publishing.'); } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not create a draft.'); } }
  return <section className="cms-imports">
    <div className="cms-import-toolbar"><div><span className="eyebrow">Private research importer</span><h2>Extract technical product data</h2><p>Only public pages from configured domains are accepted. Imported records stay private until rights are confirmed.</p></div><div className="cms-import-controls"><input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="Paste a configured product URL" /><button className="button button-dark" onClick={importUrl}>Import URL</button><label>Per source<input type="number" min="1" max="10" value={limit} onChange={(event) => setLimit(Number(event.target.value))} /></label><button className="button" onClick={sync}><RefreshCw /> Sync authorised lists</button></div></div>
    {!sources.some((source: any) => source.authorized) && <div className="cms-warning"><ShieldCheck /><div><strong>No source is approved for automatic publication.</strong><p>You can still import metadata privately. Enable “permission confirmed” only when a supplier or rights holder has authorised the intended use.</p></div></div>}
    <div className="cms-import-grid">{imports.map((item) => <article key={item.id}><div className="cms-import-image">{item.imageUrl ? <img src={item.imageUrl} alt="" /> : <Database />}</div><div className="cms-import-copy"><span>{item.sourceName}</span><h3>{item.title}</h3><p>{item.specs?.gemstone || 'Jewellery'} · {item.specs?.carat || 'Weight not parsed'} · {item.specs?.metal || 'Metal not parsed'}</p><dl><div><dt>Shape</dt><dd>{item.specs?.shape || '—'}</dd></div><div><dt>Treatment</dt><dd>{item.specs?.treatment || '—'}</dd></div><div><dt>Dimensions</dt><dd>{item.specs?.dimensions || '—'}</dd></div><div><dt>SKU</dt><dd>{item.sku || '—'}</dd></div></dl><a href={item.sourceUrl} target="_blank" rel="noreferrer">Open private source page <ExternalLink /></a><label>Media rights<select value={item.mediaRights || 'permission-required'} onChange={(event) => patch(item.id, { mediaRights: event.target.value, rightsConfirmed: false })}><option value="internal-reference">Internal reference</option><option value="permission-required">Permission required</option><option value="client-owned">Client-owned</option><option value="licensed">Licensed</option><option value="supplier-approved">Supplier-approved</option><option value="original-photography">Original photography</option><option value="original-render">Original render</option></select></label><label className="cms-check"><input type="checkbox" checked={Boolean(item.rightsConfirmed)} onChange={(event) => patch(item.id, { rightsConfirmed: event.target.checked })} /> I confirm the stated rights are documented</label><button className="button button-dark" disabled={!item.rightsConfirmed || ['permission-required','internal-reference'].includes(item.mediaRights)} onClick={() => convert(item)}>Create LuckGem draft</button></div></article>)}</div>
    {!imports.length && <EmptyState title="No private imports yet" text="Paste a configured product URL above, or add authorised product URLs to a source record." />}
  </section>;
}

function InquiriesPanel({ inquiries, token, onChanged, setStatus }: { inquiries: any[]; token: string; onChanged: () => void; setStatus: (value: string) => void }) {
  async function update(id: string, status: string) { try { await api(`/api/admin/inquiries/${id}`, { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify({ status }) }); onChanged(); } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not update enquiry.'); } }
  return <section className="cms-inquiries">{inquiries.map((item) => <article key={item.id}><header><div><strong>{item.name || 'Unnamed enquiry'}</strong><small>{new Date(item.createdAt).toLocaleString()}</small></div><select value={item.status || 'new'} onChange={(event) => update(item.id, event.target.value)}><option value="new">New</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option><option value="closed">Closed</option></select></header><span>{item.subject}</span><p>{item.message || 'No additional message.'}</p><footer><b>{item.phone || item.email || 'No contact supplied'}</b><small>{item.type}</small></footer></article>)}{!inquiries.length && <EmptyState title="No enquiries yet" text="Website enquiries will appear here and remain available after the visitor continues to WhatsApp." />}</section>;
}

function EmptyState({ title, text }: { title: string; text: string }) { return <div className="cms-empty"><BarChart3 /><h3>{title}</h3><p>{text}</p></div>; }
