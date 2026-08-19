import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const patchDir = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backup = path.join(root, `.certification-system-5.2-backup-${stamp}`);
const rel = (...parts) => path.join(root, ...parts);
const exists = (...parts) => fs.existsSync(rel(...parts));

if (!exists('package.json') || !exists('src') || !exists('server')) {
  console.error('Run this patch from the LuckGem project root.');
  process.exit(1);
}

const touched = [
  'src/types.ts','src/App.tsx','src/pages/Admin.tsx','src/components/Header.tsx','src/components/Footer.tsx','src/pages/Learn.tsx',
  'src/components/CertificationSection.tsx','src/components/CertificationLogo.tsx','src/pages/CertificationHub.tsx','src/pages/CertificationTopicDetail.tsx',
  'src/reference-ui.css','src/fallbackContent.ts','server/index.js','server/aurora-engine.js','scripts/runtime-diagnose.mjs','server/data/certificationTopics.json',
];

fs.mkdirSync(backup, { recursive: true });
for (const file of touched) {
  const src = rel(file);
  if (!fs.existsSync(src)) continue;
  const dest = path.join(backup, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}
console.log(`Backup: ${backup}`);

function read(file) { return fs.readFileSync(rel(file), 'utf8'); }
function write(file, text) { fs.mkdirSync(path.dirname(rel(file)), { recursive: true }); fs.writeFileSync(rel(file), text); }
function readJson(file, fallback = []) { try { return JSON.parse(read(file)); } catch { return fallback; } }
function writeJson(file, value) { write(file, `${JSON.stringify(value, null, 2)}\n`); }
function ensureContains(text, needle, message) { if (!text.includes(needle)) throw new Error(message || `Expected anchor not found: ${needle}`); }

// 1) Copy the responsive certification UI/pages and transparent assets.
for (const file of [
  'src/components/CertificationLogo.tsx',
  'src/components/CertificationSection.tsx',
  'src/pages/CertificationHub.tsx',
  'src/pages/CertificationTopicDetail.tsx',
]) {
  const src = path.join(patchDir, 'files', file);
  const dest = rel(file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

const assetSource = path.join(patchDir, 'assets', 'transparent');
const assetDest = rel('public','assets','certifications','transparent');
fs.mkdirSync(assetDest, { recursive: true });
for (const name of fs.readdirSync(assetSource)) {
  if (!name.toLowerCase().endsWith('.png')) continue;
  fs.copyFileSync(path.join(assetSource, name), path.join(assetDest, name));
}

// Merge the 50 topic records while preserving any edits with the same ID.
const bundledTopics = JSON.parse(fs.readFileSync(path.join(patchDir, 'files', 'server', 'data', 'certificationTopics.json'), 'utf8'));
const existingTopics = readJson('server/data/certificationTopics.json', []);
const existingById = new Map(existingTopics.map((item) => [item.id, item]));
const mergedTopics = bundledTopics.map((item) => ({ ...item, ...(existingById.get(item.id) || {}) }));
for (const item of existingTopics) if (!mergedTopics.some((entry) => entry.id === item.id)) mergedTopics.push(item);
writeJson('server/data/certificationTopics.json', mergedTopics);

// 2) Types.
let types = read('src/types.ts');
if (!types.includes('export type CertificationTopic =')) {
  const anchor = 'export type ReviewPlatform = {';
  ensureContains(types, anchor, 'Could not add CertificationTopic type.');
  types = types.replace(anchor, `export type CertificationTopic = {\n  id: string;\n  slug: string;\n  category: string;\n  title: string;\n  eyebrow?: string;\n  summary: string;\n  body: string[];\n  keyPoints?: string[];\n  labIds?: string[];\n  relatedPath?: string;\n  relatedLabel?: string;\n  published?: boolean;\n  sortOrder?: number;\n};\n\n${anchor}`);
}
if (!types.includes('certificationTopics: CertificationTopic[];')) {
  ensureContains(types, 'certifications: CertificationLab[];', 'Could not add certificationTopics to Content.');
  types = types.replace('certifications: CertificationLab[];', 'certifications: CertificationLab[];\n  certificationTopics: CertificationTopic[];');
}
write('src/types.ts', types);

// 3) App routes + content hydration.
let app = read('src/App.tsx');
if (!app.includes("import CertificationHub from './pages/CertificationHub';")) {
  const anchor = "import Learn from './pages/Learn';";
  ensureContains(app, anchor, 'Could not locate Learn import in App.tsx.');
  app = app.replace(anchor, `${anchor}\nimport CertificationHub from './pages/CertificationHub';\nimport CertificationTopicDetail from './pages/CertificationTopicDetail';`);
}
if (!app.includes('certificationTopics: safeArray(')) {
  ensureContains(app, 'certifications: safeArray(source.certifications, fallbackContent.certifications),', 'Could not locate content normalization anchor.');
  app = app.replace('certifications: safeArray(source.certifications, fallbackContent.certifications),', 'certifications: safeArray(source.certifications, fallbackContent.certifications),\n    certificationTopics: safeArray(source.certificationTopics, fallbackContent.certificationTopics),');
}
if (!app.includes('path="/learn/certification"')) {
  const anchor = '<Route path="/learn" element={<PageGate enabled={flags.learn !== false}><Learn /></PageGate>} />';
  ensureContains(app, anchor, 'Could not locate Learn route.');
  app = app.replace(anchor, `${anchor}\n            <Route path="/learn/certification" element={<PageGate enabled={flags.learn !== false}><CertificationHub /></PageGate>} />\n            <Route path="/learn/certification/:id" element={<PageGate enabled={flags.learn !== false}><CertificationTopicDetail /></PageGate>} />`);
}
write('src/App.tsx', app);

// 4) Admin: 50-topic CMS collection.
let admin = read('src/pages/Admin.tsx');
if (!admin.includes('certificationTopics: [')) {
  const anchor = '  reviews: [';
  ensureContains(admin, anchor, 'Could not locate Admin review fields.');
  const fields = `  certificationTopics: [\n    { key: 'title', label: 'Topic title', required: true }, { key: 'slug', label: 'URL slug', required: true },\n    { key: 'category', label: 'Category', options: ['Report basics','Treatment','Origin','4Cs + 3','Laboratories','Buyer workflow'] },\n    { key: 'eyebrow', label: 'Eyebrow / section label' }, { key: 'summary', label: 'Card summary', type: 'textarea', required: true },\n    { key: 'body', label: 'Article paragraphs', type: 'array', help: 'One paragraph per line.' }, { key: 'keyPoints', label: 'Key points', type: 'array' },\n    { key: 'labIds', label: 'Related laboratory IDs', type: 'array', help: 'Examples: gia, ggtl-sri-lanka, gic-colombo.' },\n    { key: 'relatedPath', label: 'Internal related URL' }, { key: 'relatedLabel', label: 'Internal related CTA label' },\n    { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },\n  ],\n`;
  admin = admin.replace(anchor, `${fields}${anchor}`);
}
if (!admin.includes("['certificationTopics', BookOpen]")) {
  admin = admin.replace("['certifications', ShieldCheck],", "['certifications', ShieldCheck], ['certificationTopics', BookOpen],");
}
if (!admin.includes("collection === 'certificationTopics'")) {
  const anchor = "  if (collection === 'certifications') return { ...base, mark: '', scope: 'International laboratory', sortOrder: 0 };";
  ensureContains(admin, anchor, 'Could not locate Admin certification empty record.');
  admin = admin.replace(anchor, `${anchor}\n  if (collection === 'certificationTopics') return { ...base, category: 'Report basics', body: [], keyPoints: [], labIds: [], sortOrder: 0 };`);
}
write('src/pages/Admin.tsx', admin);

// 5) Header/Footer/Learn links.
let header = read('src/components/Header.tsx');
if (!header.includes("['Certification knowledge', '/learn/certification']")) {
  header = header.replace("['Certification', '/learn#plus-three']", "['Laboratory reports', '/learn#laboratory-reports'], ['Certification knowledge', '/learn/certification']");
  header = header.replace("['Gemstone guides', '/learn#gemstones']", "['Gemstone guides', '/learn#gemstones'], ['Laboratory reports', '/learn#laboratory-reports'], ['Certification knowledge', '/learn/certification']");
}
write('src/components/Header.tsx', header);

let footer = read('src/components/Footer.tsx');
footer = footer.replace('<a href="#laboratory-reports">Laboratory reports</a>', '<Link to="/learn/certification">Certification & reports</Link>');
footer = footer.replace('<Link to="/learn#laboratory-reports">Laboratory reports</Link>', '<Link to="/learn/certification">Certification & reports</Link>');
write('src/components/Footer.tsx', footer);

let learn = read('src/pages/Learn.tsx');
if (!learn.includes('50 CERTIFICATION GUIDES')) {
  const anchor = '    <CertificationSection />';
  ensureContains(learn, anchor, 'Could not locate CertificationSection on Learn page.');
  const banner = `\n\n    <section className="ref-shell ref-cert-library-banner"><div><span className="ref-kicker">50 CERTIFICATION GUIDES</span><h2>Report verification, treatment, origin and laboratories—without the jargon wall.</h2><p>Use the certification library to understand what a report means, what it does not mean, and how LuckGem keeps documentation attached to the correct stone.</p></div><Link className="ref-pill-button dark" to="/learn/certification">Explore all 50 topics <ArrowRight /></Link></section>`;
  learn = learn.replace(anchor, `${anchor}${banner}`);
}
write('src/pages/Learn.tsx', learn);

// 6) Server collection, API, sitemap, production route validity.
let server = read('server/index.js');
function addArrayItem(source, name, item) {
  const re = new RegExp(`const ${name} = \\[([^\\]]*)\\];`);
  return source.replace(re, (whole, inside) => inside.includes(`'${item}'`) ? whole : `const ${name} = [${inside.trim().replace(/,?\\s*$/, '')}, '${item}'];`);
}
server = addArrayItem(server, 'collections', 'certificationTopics');
server = addArrayItem(server, 'publicCollections', 'certificationTopics');
if (!server.includes("ensureJson('certificationTopics'")) {
  if (server.includes("await ensureJson('certifications', []);")) server = server.replace("await ensureJson('certifications', []);", "await ensureJson('certifications', []);\nawait ensureJson('certificationTopics', []);");
  else if (server.includes("await ensureJson('reviews', []);")) server = server.replace("await ensureJson('reviews', []);", "await ensureJson('reviews', []);\nawait ensureJson('certificationTopics', []);");
}

// Sitemap block.
const sitemapStart = server.indexOf("app.get('/sitemap.xml'");
if (sitemapStart >= 0) {
  const sitemapEnd = server.indexOf("\napp.get('/api/health'", sitemapStart);
  if (sitemapEnd > sitemapStart) {
    let block = server.slice(sitemapStart, sitemapEnd);
    if (!block.includes('certificationTopics')) {
      block = block.replace("const [products, gems, journeys, posts] = await Promise.all(['products','gems','journeys','posts'].map((name) => readJson(name)));", "const [products, gems, journeys, posts, certificationTopics] = await Promise.all(['products','gems','journeys','posts','certificationTopics'].map((name) => readJson(name)));");
      block = block.replace("'/occasions', '/learn',", "'/occasions', '/learn', '/learn/certification',");
      block = block.replace("    for (const item of posts.filter((item) => item.published)) urls.add(`/journal/${encodeURIComponent(item.slug || item.id)}`);", "    for (const item of posts.filter((item) => item.published)) urls.add(`/journal/${encodeURIComponent(item.slug || item.id)}`);\n    for (const item of certificationTopics.filter((item) => item.published !== false)) urls.add(`/learn/certification/${encodeURIComponent(item.slug || item.id)}`);");
      server = server.slice(0, sitemapStart) + block + server.slice(sitemapEnd);
    }
  }
}

// /api/content block.
const contentStart = server.indexOf("app.get('/api/content'");
if (contentStart >= 0) {
  const contentEnd = server.indexOf('\nfor (const collection of publicCollections)', contentStart);
  if (contentEnd > contentStart) {
    let block = server.slice(contentStart, contentEnd);
    if (!block.includes('certificationTopics')) {
      block = block.replace(/\[products, gems, journeys, stories, posts, pages, reviews, certifications, settings\]/, '[products, gems, journeys, stories, posts, pages, reviews, certifications, certificationTopics, settings]');
      block = block.replace(/readJson\('certifications'\),\s*readJson\('settings'\)/, "readJson('certifications'), readJson('certificationTopics'), readJson('settings')");
      block = block.replace(/(certifications:\s*certifications\.filter\([^\n]+\n)/, `$1      certificationTopics: certificationTopics.filter((x) => x.published !== false).sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),\n`);
      server = server.slice(0, contentStart) + block + server.slice(contentEnd);
    }
  }
}

// Production 404 route awareness.
server = server.replace("'/learn', '/contact'", "'/learn', '/contact', '/learn/certification'");
if (!server.includes("['/learn/certification/', 'certificationTopics']")) {
  server = server.replace("['/designs/', 'products'], ['/gemstones/', 'gems'], ['/journeys/', 'journeys'], ['/journal/', 'posts'],", "['/designs/', 'products'], ['/gemstones/', 'gems'], ['/journeys/', 'journeys'], ['/journal/', 'posts'], ['/learn/certification/', 'certificationTopics'],");
}
write('server/index.js', server);

// 7) Aurora grounding: add all 50 guides without replacing the current Groq engine.
const engineFile = 'server/aurora-engine.js';
if (exists(engineFile)) {
  let engine = read(engineFile);
  if (!engine.includes("readJson(dataDir, 'certificationTopics'")) {
    engine = engine.replace(/const \[products, gems, posts, pages, journeys, stories, reviews, certifications, settings\] = await Promise\.all\(\[/, 'const [products, gems, posts, pages, journeys, stories, reviews, certifications, certificationTopics, settings] = await Promise.all([');
    engine = engine.replace(/const \[products, gems, posts, pages, journeys, stories, reviews, settings\] = await Promise\.all\(\[/, 'const [products, gems, posts, pages, journeys, stories, reviews, certificationTopics, settings] = await Promise.all([');
    const settingRead = "    readJson(dataDir, 'settings', {}),";
    if (engine.includes(settingRead)) engine = engine.replace(settingRead, `    readJson(dataDir, 'certificationTopics', []),\n${settingRead}`);
  }
  if (!engine.includes("...certificationTopics.filter((x) => x.published !== false)")) {
    const siteFacts = '    ...buildSiteFacts(settings),';
    if (engine.includes(siteFacts)) engine = engine.replace(siteFacts, "    ...certificationTopics.filter((x) => x.published !== false).map((x) => contentRecord(x, 'Guide', '/learn/certification')),\n" + siteFacts);
  }
  write(engineFile, engine);
}

// 8) Preflight validation.
const diagFile = 'scripts/runtime-diagnose.mjs';
if (exists(diagFile)) {
  let diag = read(diagFile);
  if (!diag.includes("certificationTopics: ['id', 'slug', 'category', 'title', 'summary']")) {
    const anchor = "  certifications: ['id', 'name', 'website'],";
    if (diag.includes(anchor)) diag = diag.replace(anchor, `${anchor}\n  certificationTopics: ['id', 'slug', 'category', 'title', 'summary'],`);
    else diag = diag.replace("  reviews: ['id', 'platform', 'provider'],", "  reviews: ['id', 'platform', 'provider'],\n  certificationTopics: ['id', 'slug', 'category', 'title', 'summary'],");
  }
  if (!diag.includes("if (name === 'certificationTopics')")) {
    const anchor = "    if (name === 'sources') {";
    if (diag.includes(anchor)) diag = diag.replace(anchor, `    if (name === 'certificationTopics') {\n      if (!Array.isArray(record.body) || record.body.length < 1) fail(\`\${record.id}: certification topic needs at least one body paragraph\`);\n      if (!Array.isArray(record.keyPoints) || record.keyPoints.length < 2) fail(\`\${record.id}: certification topic needs at least two key points\`);\n      if (record.relatedPath && !String(record.relatedPath).startsWith('/')) fail(\`\${record.id}: relatedPath must be an internal absolute path\`);\n    }\n\n${anchor}`);
  }
  write(diagFile, diag);
}

// 9) CSS: certification UI + full-width responsive QA. Append once.
let css = read('src/reference-ui.css');
const cssPatch = fs.readFileSync(path.join(patchDir, 'certification-system-5.2.css'), 'utf8');
if (!css.includes('5.2 — CERTIFICATION KNOWLEDGE + RESPONSIVE QA')) css += `\n\n${cssPatch}\n`;
write('src/reference-ui.css', css);

// 10) Rebuild bundled fallback so API restarts still have the 50 guides.
const fallbackNames = ['products','gems','journeys','stories','posts','pages','reviews','certifications','certificationTopics'];
const fallback = {};
for (const name of fallbackNames) fallback[name] = readJson(`server/data/${name}.json`, []);
fallback.settings = readJson('server/data/settings.json', {});
write('src/fallbackContent.ts', `import type { Content } from './types';\n\nexport const fallbackContent: Content = ${JSON.stringify(fallback, null, 2)} as Content;\n`);

console.log('LuckGem Certification System 5.2 applied.');
console.log(`Certification topics available: ${mergedTopics.length}`);
console.log('Transparent logo assets: public/assets/certifications/transparent/');
console.log('Routes: /learn/certification and /learn/certification/:slug');
console.log('Admin collection: certificationTopics');
console.log('Responsive QA CSS covers wide desktop, tablet, mobile and <=390px phones.');
