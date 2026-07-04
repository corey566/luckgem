import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { load as loadHtml } from 'cheerio';
import { nanoid } from 'nanoid';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { URL } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'uploads');
const backupDir = path.join(dataDir, 'backups');
const distDir = path.join(root, 'dist');
const port = Number(process.env.PORT || 8787);
const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.ADMIN_SECRET || 'replace-this-admin-secret-before-production';
const adminPassword = process.env.ADMIN_PASSWORD || 'change-this-password';
const allowedDevOrigins = new Set([
  'http://localhost:5173', 'http://127.0.0.1:5173',
  'http://localhost:4173', 'http://127.0.0.1:4173',
]);
const configuredOrigins = String(process.env.CLIENT_ORIGIN || '').split(',').map((item) => item.trim()).filter(Boolean);

await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(uploadsDir, { recursive: true });
await fs.mkdir(backupDir, { recursive: true });

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedDevOrigins.has(origin) || configuredOrigins.includes(origin)) return callback(null, true);
    if (isProduction && configuredOrigins.length === 0) return callback(null, true); // same-origin deployments normally omit Origin
    callback(new Error('Origin not allowed'));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));
app.use('/uploads', express.static(uploadsDir, { maxAge: isProduction ? '7d' : 0 }));

const apiLimiter = rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: true, legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 12, standardHeaders: true, legacyHeaders: false });
const inquiryLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 12, standardHeaders: true, legacyHeaders: false });
app.use('/api', apiLimiter);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safe = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 60);
      cb(null, `${Date.now()}-${safe || 'media'}-${nanoid(5)}${ext}`);
    },
  }),
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const allowed = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm))$/i.test(file.mimetype);
    cb(allowed ? null : new Error('Only JPG, PNG, WebP, GIF, MP4 and WebM files are accepted.'), allowed);
  },
});

const collections = ['products', 'gems', 'journeys', 'stories', 'posts', 'pages', 'sources', 'imports', 'inquiries', 'media'];
const publicCollections = ['products', 'gems', 'journeys', 'stories', 'posts', 'pages'];
const writeLocks = new Map();

async function ensureJson(name, fallback = []) {
  const file = path.join(dataDir, `${name}.json`);
  try { await fs.access(file); }
  catch { await fs.writeFile(file, JSON.stringify(fallback, null, 2), 'utf8'); }
}
for (const name of collections) await ensureJson(name, []);
await ensureJson('settings', {});

async function readJson(name) {
  const file = path.join(dataDir, `${name}.json`);
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (error) {
    console.error(`Could not read ${name}.json`, error);
    throw new Error(`Content store “${name}” is unavailable.`);
  }
}

async function atomicWrite(name, value) {
  const previous = writeLocks.get(name) || Promise.resolve();
  const next = previous.then(async () => {
    const file = path.join(dataDir, `${name}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    try {
      const current = await fs.readFile(file, 'utf8').catch(() => '');
      if (current) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backup = path.join(backupDir, `${name}-${stamp}.json`);
        await fs.writeFile(backup, current, 'utf8');
        const backups = (await fs.readdir(backupDir)).filter((item) => item.startsWith(`${name}-`)).sort().reverse();
        await Promise.all(backups.slice(20).map((item) => fs.unlink(path.join(backupDir, item)).catch(() => {})));
      }
      await fs.writeFile(tmp, JSON.stringify(value, null, 2), 'utf8');
      await fs.rename(tmp, file);
    } finally {
      await fs.unlink(tmp).catch(() => {});
    }
  });
  writeLocks.set(name, next.catch(() => {}));
  return next;
}

function cleanObject(value) {
  if (Array.isArray(value)) return value.map(cleanObject);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !['__proto__', 'constructor', 'prototype'].includes(key)).map(([key, val]) => [key, cleanObject(val)]));
}

const idSchema = z.string().trim().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
const recordSchema = z.record(z.string(), z.any()).refine((record) => !record.id || idSchema.safeParse(record.id).success, 'Invalid record id');
const inquirySchema = z.object({
  type: z.string().max(40).default('web'),
  name: z.string().trim().max(120).default(''),
  email: z.string().trim().email().or(z.literal('')).default(''),
  phone: z.string().trim().max(40).default(''),
  subject: z.string().trim().min(1).max(180),
  message: z.string().trim().max(4000).default(''),
  itemId: z.string().trim().max(120).default(''),
});

function publicSettings(settings) {
  const { adminPasswordHash, adminSecret, ...safe } = settings || {};
  return {
    ...safe,
    whatsappNumber: process.env.WHATSAPP_NUMBER || safe.whatsappNumber || '',
    usdToLkr: Number(process.env.USD_TO_LKR || safe.usdToLkr || 325),
    features: {
      products: safe.features?.products !== false,
      gems: safe.features?.gems !== false,
      journeys: safe.features?.journeys !== false,
      journal: safe.features?.journal !== false,
    },
  };
}

function createToken() {
  return jwt.sign({ role: 'admin', aud: 'luckgem-cms' }, jwtSecret, { expiresIn: '12h', issuer: 'luckgem-local' });
}

function requireAdmin(req, res, next) {
  try {
    const bearer = req.get('authorization')?.replace(/^Bearer\s+/i, '');
    const token = bearer || req.cookies?.luckgem_admin;
    if (!token) return res.status(401).json({ error: 'Admin login required.' });
    jwt.verify(token, jwtSecret, { audience: 'luckgem-cms', issuer: 'luckgem-local' });
    next();
  } catch {
    res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
  }
}

function normalizeRecord(body, existing = {}) {
  const clean = cleanObject(body || {});
  const id = clean.id || existing.id || nanoid(12);
  const now = new Date().toISOString();
  return { ...existing, ...clean, id, updatedAt: now, createdAt: existing.createdAt || clean.createdAt || now };
}

async function listMedia() {
  const records = await readJson('media');
  const known = new Set(records.map((item) => item.filename));
  const files = await fs.readdir(uploadsDir).catch(() => []);
  let changed = false;
  for (const filename of files) {
    if (filename === '.gitkeep' || known.has(filename)) continue;
    const stat = await fs.stat(path.join(uploadsDir, filename));
    records.push({ id: nanoid(10), filename, url: `/uploads/${filename}`, type: filename.match(/\.(mp4|webm)$/i) ? 'video' : 'image', title: filename, alt: '', size: stat.size, createdAt: stat.birthtime.toISOString() });
    changed = true;
  }
  if (changed) await atomicWrite('media', records);
  return records;
}

app.get('/api/health', async (_req, res) => {
  const settings = publicSettings(await readJson('settings').catch(() => ({})));
  res.json({ ok: true, service: 'luckgem-cms', version: '2.0.0', journeysEnabled: settings.features.journeys, time: new Date().toISOString() });
});

app.get('/api/content', async (_req, res, next) => {
  try {
    const [products, gems, journeys, stories, posts, pages, settings] = await Promise.all([
      readJson('products'), readJson('gems'), readJson('journeys'), readJson('stories'), readJson('posts'), readJson('pages'), readJson('settings'),
    ]);
    const safe = publicSettings(settings);
    res.json({
      products: safe.features.products ? products.filter((x) => x.published) : [],
      gems: safe.features.gems ? gems.filter((x) => x.published) : [],
      journeys: safe.features.journeys ? journeys.filter((x) => x.published) : [],
      stories: stories.filter((x) => x.published),
      posts: safe.features.journal ? posts.filter((x) => x.published) : [],
      pages: pages.filter((x) => x.published),
      settings: safe,
    });
  } catch (error) { next(error); }
});

for (const collection of publicCollections) {
  app.get(`/api/${collection}`, async (_req, res, next) => {
    try { res.json((await readJson(collection)).filter((item) => item.published)); }
    catch (error) { next(error); }
  });
  app.get(`/api/${collection}/:id`, async (req, res, next) => {
    try {
      const item = (await readJson(collection)).find((entry) => entry.id === req.params.id && entry.published);
      if (!item) return res.status(404).json({ error: 'Not found.' });
      res.json(item);
    } catch (error) { next(error); }
  });
}

app.post('/api/inquiries', inquiryLimiter, async (req, res, next) => {
  try {
    const parsed = inquirySchema.parse(req.body);
    const inquiries = await readJson('inquiries');
    const item = { id: nanoid(12), ...parsed, status: 'new', createdAt: new Date().toISOString(), userAgent: req.get('user-agent') || '' };
    inquiries.unshift(item);
    await atomicWrite('inquiries', inquiries.slice(0, 5000));
    res.status(201).json({ ok: true, id: item.id });
  } catch (error) { next(error); }
});

app.post('/api/admin/login', loginLimiter, async (req, res, next) => {
  try {
    const password = String(req.body?.password || '');
    const settings = await readJson('settings');
    const hash = settings.adminPasswordHash;
    const valid = hash ? await bcrypt.compare(password, hash) : password === adminPassword;
    if (!valid) return res.status(401).json({ error: 'Incorrect password.' });
    const token = createToken();
    res.cookie('luckgem_admin', token, { httpOnly: true, sameSite: 'lax', secure: isProduction, maxAge: 12 * 60 * 60 * 1000 });
    res.json({ token, expiresIn: 43_200 });
  } catch (error) { next(error); }
});

app.post('/api/admin/logout', (_req, res) => {
  res.clearCookie('luckgem_admin');
  res.json({ ok: true });
});

app.get('/api/admin/snapshot', requireAdmin, async (_req, res, next) => {
  try {
    const entries = await Promise.all([...collections, 'settings'].map(async (name) => [name, name === 'media' ? await listMedia() : await readJson(name)]));
    res.json(Object.fromEntries(entries));
  } catch (error) { next(error); }
});

for (const collection of collections.filter((name) => !['imports', 'media', 'inquiries'].includes(name))) {
  app.post(`/api/admin/${collection}`, requireAdmin, async (req, res, next) => {
    try {
      const body = recordSchema.parse(req.body);
      const list = await readJson(collection);
      const record = normalizeRecord(body);
      if (list.some((item) => item.id === record.id)) return res.status(409).json({ error: 'A record with that id already exists.' });
      list.unshift(record);
      await atomicWrite(collection, list);
      res.status(201).json(record);
    } catch (error) { next(error); }
  });
  app.put(`/api/admin/${collection}/:id`, requireAdmin, async (req, res, next) => {
    try {
      const body = recordSchema.parse(req.body);
      const list = await readJson(collection);
      const index = list.findIndex((item) => item.id === req.params.id);
      if (index < 0) return res.status(404).json({ error: 'Record not found.' });
      list[index] = normalizeRecord({ ...body, id: req.params.id }, list[index]);
      await atomicWrite(collection, list);
      res.json(list[index]);
    } catch (error) { next(error); }
  });
  app.delete(`/api/admin/${collection}/:id`, requireAdmin, async (req, res, next) => {
    try {
      const list = await readJson(collection);
      const nextList = list.filter((item) => item.id !== req.params.id);
      if (nextList.length === list.length) return res.status(404).json({ error: 'Record not found.' });
      await atomicWrite(collection, nextList);
      res.json({ ok: true });
    } catch (error) { next(error); }
  });
}

app.put('/api/admin/settings', requireAdmin, async (req, res, next) => {
  try {
    const current = await readJson('settings');
    const clean = cleanObject(req.body || {});
    if (clean.newAdminPassword) {
      if (String(clean.newAdminPassword).length < 10) return res.status(400).json({ error: 'Admin password must contain at least 10 characters.' });
      clean.adminPasswordHash = await bcrypt.hash(String(clean.newAdminPassword), 12);
      delete clean.newAdminPassword;
    }
    const nextSettings = { ...current, ...clean, updatedAt: new Date().toISOString() };
    await atomicWrite('settings', nextSettings);
    res.json(publicSettings(nextSettings));
  } catch (error) { next(error); }
});

app.get('/api/admin/media', requireAdmin, async (_req, res, next) => {
  try { res.json(await listMedia()); } catch (error) { next(error); }
});

app.post('/api/admin/media', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Choose a media file.' });
    const media = await readJson('media');
    const record = {
      id: nanoid(10), filename: req.file.filename, url: `/uploads/${req.file.filename}`,
      type: req.file.mimetype.startsWith('video/') ? 'video' : 'image', title: req.body.title || req.file.originalname,
      alt: req.body.alt || '', size: req.file.size, createdAt: new Date().toISOString(),
    };
    media.unshift(record);
    await atomicWrite('media', media);
    res.status(201).json(record);
  } catch (error) { next(error); }
});

app.delete('/api/admin/media/:id', requireAdmin, async (req, res, next) => {
  try {
    const media = await readJson('media');
    const item = media.find((entry) => entry.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Media not found.' });
    if (item.url?.startsWith('/uploads/')) await fs.unlink(path.join(uploadsDir, path.basename(item.url))).catch(() => {});
    await atomicWrite('media', media.filter((entry) => entry.id !== req.params.id));
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.put('/api/admin/inquiries/:id', requireAdmin, async (req, res, next) => {
  try {
    const list = await readJson('inquiries');
    const index = list.findIndex((item) => item.id === req.params.id);
    if (index < 0) return res.status(404).json({ error: 'Inquiry not found.' });
    list[index] = { ...list[index], ...cleanObject(req.body), id: req.params.id, updatedAt: new Date().toISOString() };
    await atomicWrite('inquiries', list);
    res.json(list[index]);
  } catch (error) { next(error); }
});

function sourceForUrl(url, sources) {
  const target = new URL(url);
  return sources.find((source) => {
    try { return target.hostname.replace(/^www\./, '') === new URL(source.baseUrl).hostname.replace(/^www\./, ''); }
    catch { return false; }
  });
}

async function fetchText(url, timeoutMs = 18_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'LuckGemResearchBot/2.0 (+private catalogue research; contact site administrator)' },
    });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}.`);
    const type = response.headers.get('content-type') || '';
    if (!/(text\/html|application\/xml|text\/xml|application\/ld\+json)/i.test(type)) throw new Error('Unsupported source content type.');
    return await response.text();
  } finally { clearTimeout(timer); }
}

async function robotsAllows(url) {
  const target = new URL(url);
  const robotsUrl = `${target.protocol}//${target.host}/robots.txt`;
  try {
    const text = await fetchText(robotsUrl, 8000);
    const groups = text.split(/\n(?=user-agent\s*:)/i);
    const relevant = groups.filter((group) => /user-agent\s*:\s*(\*|LuckGemResearchBot)/i.test(group));
    const pathName = target.pathname || '/';
    for (const group of relevant) {
      for (const match of group.matchAll(/^disallow\s*:\s*(.+)$/gim)) {
        const rule = match[1].trim();
        if (rule && rule !== '/' && pathName.startsWith(rule)) return false;
        if (rule === '/') return false;
      }
    }
    return true;
  } catch { return true; }
}

function extractJsonLd($) {
  const objects = [];
  $('script[type="application/ld+json"]').each((_i, el) => {
    try {
      const parsed = JSON.parse($(el).text());
      const stack = Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed];
      for (const item of stack) if (item && typeof item === 'object') objects.push(item);
    } catch {}
  });
  return objects;
}

function flattenProductLd(objects) {
  const all = [...objects];
  for (const obj of objects) if (Array.isArray(obj['@graph'])) all.push(...obj['@graph']);
  return all.find((item) => {
    const type = item?.['@type'];
    return type === 'Product' || (Array.isArray(type) && type.includes('Product'));
  }) || {};
}

function textValue(value) {
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join(', ');
  if (value && typeof value === 'object') return value.name || value.value || value.url || '';
  return value == null ? '' : String(value);
}

function inferSpecs(text) {
  const normalized = text.replace(/\s+/g, ' ');
  const match = (regex) => normalized.match(regex)?.[1]?.trim() || '';
  return {
    carat: match(/(?:carat|ct|cts)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:ct|cts)?)/i) || match(/([0-9]+(?:\.[0-9]+)?)\s*(?:ct|cts|carat)/i),
    metal: match(/((?:9|10|14|18|20|21|22|24)\s*(?:k|kt|karat)[^,.]{0,35}(?:gold|white gold|yellow gold|rose gold)?)/i) || match(/(platinum|sterling silver|silver)/i),
    gemstone: match(/(blue sapphire|pink sapphire|yellow sapphire|padparadscha sapphire|star sapphire|sapphire|ruby|emerald|spinel|chrysoberyl|cat'?s eye|garnet|aquamarine|topaz)/i),
    shape: match(/(oval|cushion|pear|round|emerald|marquise|heart|radiant|princess|baguette|cabochon)\s*(?:cut|shape)?/i),
    treatment: match(/(unheated|no heat|heated|heat treated|untreated|diffusion treated|fracture filled)/i),
    dimensions: match(/([0-9]+(?:\.[0-9]+)?\s*[×x]\s*[0-9]+(?:\.[0-9]+)?(?:\s*[×x]\s*[0-9]+(?:\.[0-9]+)?)?\s*mm)/i),
    sku: match(/(?:sku|item code|design no\.?|product code)\s*[:#-]?\s*([A-Z0-9_-]{3,30})/i),
  };
}

async function extractProduct(url, source) {
  if (!(await robotsAllows(url))) throw new Error('The source robots.txt does not allow this page to be imported.');
  const html = await fetchText(url);
  const $ = loadHtml(html);
  const ld = flattenProductLd(extractJsonLd($));
  const title = textValue(ld.name) || $('meta[property="og:title"]').attr('content') || $('h1').first().text().trim() || $('title').text().trim();
  const description = textValue(ld.description) || $('meta[property="og:description"]').attr('content') || $('meta[name="description"]').attr('content') || $('.product-description, .woocommerce-product-details__short-description').first().text().trim();
  const imageValue = ld.image || $('meta[property="og:image"]').attr('content') || $('img').first().attr('src') || '';
  const rawImageUrl = textValue(imageValue);
  let imageUrl = rawImageUrl;
  try { imageUrl = rawImageUrl ? new URL(rawImageUrl, url).href : ''; } catch {}
  const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers || {};
  const bodyText = $('body').text();
  const specs = inferSpecs(`${title} ${description} ${bodyText.slice(0, 12000)}`);
  return {
    id: nanoid(14), sourceId: source.id, sourceName: source.name, sourceUrl: url,
    importedAt: new Date().toISOString(), title: title.slice(0, 240), description: description.slice(0, 6000), imageUrl,
    sourcePrice: textValue(offer.price), currency: textValue(offer.priceCurrency), availability: textValue(offer.availability),
    sku: textValue(ld.sku) || specs.sku, brand: textValue(ld.brand), specs,
    reviewStatus: 'needs-review', mediaRights: source.authorized ? 'supplier-approved' : 'permission-required',
    rightsConfirmed: Boolean(source.authorized), publishable: false,
  };
}



async function discoverSourceProductUrls(source, limit = 3) {
  const explicit = Array.isArray(source.productUrls) ? source.productUrls.filter(Boolean) : [];
  if (explicit.length) return explicit.slice(0, limit);
  if (!source.authorized) return [];

  const base = new URL(source.baseUrl);
  const candidates = [`${base.origin}/sitemap.xml`, `${base.origin}/sitemap_index.xml`, `${base.origin}/product-sitemap.xml`];
  const seen = new Set();
  const productUrls = [];

  async function readSitemap(url, depth = 0) {
    if (depth > 1 || seen.has(url) || productUrls.length >= limit) return;
    seen.add(url);
    try {
      const xml = await fetchText(url, 12_000);
      const locations = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map((match) => match[1].trim());
      for (const location of locations) {
        if (productUrls.length >= limit) break;
        let parsed;
        try { parsed = new URL(location); } catch { continue; }
        if (parsed.hostname.replace(/^www\./, '') !== base.hostname.replace(/^www\./, '')) continue;
        if (/sitemap/i.test(parsed.pathname)) await readSitemap(parsed.href, depth + 1);
        else if (/(product|shop|jewellery|jewelry|ring|gem|sapphire|collection)/i.test(parsed.pathname)) productUrls.push(parsed.href);
      }
    } catch {}
  }

  for (const candidate of candidates) {
    await readSitemap(candidate);
    if (productUrls.length >= limit) break;
  }
  return [...new Set(productUrls)].slice(0, limit);
}

app.post('/api/admin/imports/sync', requireAdmin, async (req, res, next) => {
  try {
    const perSource = Math.max(1, Math.min(10, Number(req.body?.perSource || 3)));
    const requestedSourceId = String(req.body?.sourceId || '');
    const sources = (await readJson('sources')).filter((source) => source.enabled && source.authorized && (!requestedSourceId || source.id === requestedSourceId));
    if (!sources.length) return res.json({ ok: true, imported: 0, results: [], message: 'No enabled source with confirmed permission was found.' });

    const imports = await readJson('imports');
    const results = [];
    let importedCount = 0;
    for (const source of sources) {
      const urls = await discoverSourceProductUrls(source, perSource);
      let sourceCount = 0;
      const errors = [];
      for (const url of urls) {
        try {
          const record = await extractProduct(url, source);
          const existing = imports.findIndex((item) => item.sourceUrl === record.sourceUrl);
          if (existing >= 0) imports[existing] = { ...imports[existing], ...record, id: imports[existing].id };
          else imports.unshift(record);
          sourceCount += 1; importedCount += 1;
          await new Promise((resolve) => setTimeout(resolve, 900));
        } catch (error) { errors.push({ url, error: error?.message || 'Import failed' }); }
      }
      results.push({ sourceId: source.id, sourceName: source.name, imported: sourceCount, checked: urls.length, errors });
    }
    await atomicWrite('imports', imports.slice(0, 10_000));
    res.json({ ok: true, imported: importedCount, results });
  } catch (error) { next(error); }
});

app.post('/api/admin/imports/url', requireAdmin, async (req, res, next) => {
  try {
    const url = z.string().url().parse(req.body?.url);
    const sources = await readJson('sources');
    const source = sourceForUrl(url, sources);
    if (!source || !source.enabled) return res.status(400).json({ error: 'This domain is not enabled in Sources.' });
    const record = await extractProduct(url, source);
    const imports = await readJson('imports');
    const existing = imports.findIndex((item) => item.sourceUrl === record.sourceUrl);
    if (existing >= 0) imports[existing] = { ...imports[existing], ...record, id: imports[existing].id };
    else imports.unshift(record);
    await atomicWrite('imports', imports);
    res.status(201).json(record);
  } catch (error) { next(error); }
});

app.put('/api/admin/imports/:id', requireAdmin, async (req, res, next) => {
  try {
    const imports = await readJson('imports');
    const index = imports.findIndex((item) => item.id === req.params.id);
    if (index < 0) return res.status(404).json({ error: 'Import not found.' });
    imports[index] = { ...imports[index], ...cleanObject(req.body), id: req.params.id, updatedAt: new Date().toISOString() };
    await atomicWrite('imports', imports);
    res.json(imports[index]);
  } catch (error) { next(error); }
});

app.delete('/api/admin/imports/:id', requireAdmin, async (req, res, next) => {
  try {
    const imports = await readJson('imports');
    await atomicWrite('imports', imports.filter((item) => item.id !== req.params.id));
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.post('/api/admin/imports/:id/create-luckgem-version', requireAdmin, async (req, res, next) => {
  try {
    const imports = await readJson('imports');
    const imported = imports.find((item) => item.id === req.params.id);
    if (!imported) return res.status(404).json({ error: 'Import not found.' });
    const mediaRights = req.body?.mediaRights || imported.mediaRights;
    const allowedRights = ['client-owned', 'licensed', 'supplier-approved', 'original-photography', 'original-render'];
    if (!imported.rightsConfirmed || !allowedRights.includes(mediaRights)) {
      return res.status(400).json({ error: 'Confirm image/design rights before converting this record into a public product draft.' });
    }
    const products = await readJson('products');
    const title = String(req.body?.title || imported.title || 'Imported design').slice(0, 180);
    const product = normalizeRecord({
      id: `design-${nanoid(9)}`, title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90),
      category: req.body?.category || 'Design Inspiration', label: 'Made to order', image: req.body?.image || imported.imageUrl,
      gallery: req.body?.gallery || [req.body?.image || imported.imageUrl].filter(Boolean),
      gemstone: imported.specs?.gemstone || 'Selected to brief', carat: imported.specs?.carat || 'Confirmed during sourcing',
      shape: imported.specs?.shape || 'Custom', treatment: imported.specs?.treatment || 'Disclosed per selected stone',
      dimensions: imported.specs?.dimensions || '', metal: imported.specs?.metal || 'Selected to brief',
      description: req.body?.description || 'A made-to-order LuckGem interpretation developed around the selected gemstone, wearer and production brief.',
      longDescription: req.body?.longDescription || '', production: '4–8 weeks after design approval', customOptions: ['Gemstone', 'Metal', 'Setting profile', 'Engraving'],
      sourceImportId: imported.id, mediaRights, rightsConfirmed: true, published: false, featured: false,
    });
    products.unshift(product);
    await atomicWrite('products', products);
    res.status(201).json(product);
  } catch (error) { next(error); }
});

if (fsSync.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: isProduction ? '1d' : 0 }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues.map((issue) => issue.message).join(', ') });
  if (error instanceof multer.MulterError) return res.status(400).json({ error: error.message });
  res.status(error?.status || 500).json({ error: error?.message || 'Unexpected server error.' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`LuckGem CMS 2.0 running on http://0.0.0.0:${port}`);
  if (jwtSecret.includes('replace-this')) console.warn('WARNING: set ADMIN_SECRET before production deployment.');
});
