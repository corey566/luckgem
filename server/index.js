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
import nodemailer from 'nodemailer';
import sharp from 'sharp';
import { createAuroraHandlers } from './aurora-engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const seedDataDir = path.join(__dirname, 'data');
const seedUploadsDir = path.join(__dirname, 'uploads');
const persistentRoot = process.env.PERSIST_ROOT ? path.resolve(process.env.PERSIST_ROOT) : null;
const dataDir = persistentRoot ? path.join(persistentRoot, 'data') : seedDataDir;
const uploadsDir = persistentRoot ? path.join(persistentRoot, 'uploads') : seedUploadsDir;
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

// On the first production boot, seed the persistent disk from the versioned CMS data.
// Existing persistent files are never overwritten by a deploy.
if (persistentRoot) {
  const seedFiles = await fs.readdir(seedDataDir).catch(() => []);
  for (const filename of seedFiles.filter((name) => name.endsWith('.json'))) {
    const source = path.join(seedDataDir, filename);
    const destination = path.join(dataDir, filename);
    try { await fs.access(destination); }
    catch { await fs.copyFile(source, destination); }
  }

  const seedUploads = await fs.readdir(seedUploadsDir).catch(() => []);
  for (const filename of seedUploads.filter((name) => name !== '.gitkeep')) {
    const source = path.join(seedUploadsDir, filename);
    const destination = path.join(uploadsDir, filename);
    try { await fs.access(destination); }
    catch { await fs.copyFile(source, destination).catch(() => {}); }
  }
}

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
const auroraLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
app.use('/api', apiLimiter);

// Aurora 4.7: Groq tool-calling companion is registered before the legacy Aurora route below.
const auroraHandlers = createAuroraHandlers({ dataDir });
app.get('/api/aurora/status', auroraHandlers.status);
app.post('/api/aurora', auroraLimiter, auroraHandlers.chat);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const allowed = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm))$/i.test(file.mimetype);
    cb(allowed ? null : new Error('Only JPG, PNG, WebP, GIF, MP4 and WebM files are accepted.'), allowed);
  },
});

function uploadBaseName(originalname = 'media') {
  const ext = path.extname(originalname).toLowerCase();
  return path.basename(originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 60) || 'media';
}

async function persistUpload(file) {
  const base = uploadBaseName(file.originalname);
  if (file.mimetype.startsWith('video/')) {
    const ext = file.mimetype === 'video/webm' ? '.webm' : '.mp4';
    const filename = `${Date.now()}-${base}-${nanoid(5)}${ext}`;
    await fs.writeFile(path.join(uploadsDir, filename), file.buffer);
    return { filename, size: file.buffer.length, originalSize: file.size, optimized: false };
  }

  try {
    const pipeline = sharp(file.buffer, { animated: false }).rotate();
    const inputMeta = await pipeline.metadata();
    const output = await pipeline
      .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88, effort: 4 })
      .toBuffer();
    const outputMeta = await sharp(output).metadata();
    const filename = `${Date.now()}-${base}-${nanoid(5)}.webp`;
    await fs.writeFile(path.join(uploadsDir, filename), output);
    return {
      filename,
      size: output.length,
      originalSize: file.size,
      optimized: true,
      width: outputMeta.width || inputMeta.width || null,
      height: outputMeta.height || inputMeta.height || null,
    };
  } catch {
    const error = new Error('The image could not be decoded. Please upload a valid JPG, PNG, WebP or GIF file.');
    error.statusCode = 400;
    throw error;
  }
}

const collections = ['products', 'gems', 'journeys', 'stories', 'posts', 'pages', 'reviews', 'sources', 'imports', 'inquiries', 'media', 'certifications', 'certificationTopics'];
const publicCollections = ['products', 'gems', 'journeys', 'stories', 'posts', 'pages', 'reviews', 'certifications', 'certificationTopics'];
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
    throw new Error(`Content store â€œ${name}â€ is unavailable.`);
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
  requestedAction: z.enum(['general', 'purchase', 'custom-quote', 'gem-custom', 'journey']).default('general'),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().or(z.literal('')).default(''),
  phone: z.string().trim().max(40).default(''),
  subject: z.string().trim().min(1).max(180),
  message: z.string().trim().max(4000).default(''),
  itemId: z.string().trim().max(120).default(''),
  itemType: z.enum(['product', 'gem', 'journey', 'general']).default('general'),
  sourcePrice: z.coerce.number().nonnegative().optional(),
  currency: z.string().trim().max(8).default('USD'),
  configuration: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
});

const auroraSchema = z.object({
  message: z.string().trim().min(2).max(800),
  context: z.object({ path: z.string().max(300).default('/'), search: z.string().max(500).default('') }).optional(),
  history: z.array(z.object({ role: z.enum(['user','aurora']), text: z.string().max(800) })).max(8).optional(),
});

const groqAuroraOutputSchema = z.object({
  answer: z.string().trim().min(1).max(1800),
  result_ids: z.array(z.string().trim().max(20)).max(5).default([]),
  action_intents: z.array(z.enum(['finder', 'inquiry', 'browse_jewellery', 'browse_gemstones', 'learn', 'customize_current'])).max(3).default([]),
  suggestions: z.array(z.string().trim().min(1).max(120)).max(4).default([]),
});

const quoteSchema = z.object({
  amount: z.coerce.number().positive(),
  items: z.array(z.object({ label: z.string().trim().min(1).max(160), amount: z.coerce.number().nonnegative() })).max(30).default([]),
  currency: z.string().trim().min(3).max(8).default('USD'),
  validUntil: z.string().trim().max(40).default(''),
  production: z.string().trim().max(180).default(''),
  deposit: z.string().trim().max(120).default(''),
  notes: z.string().trim().max(4000).default(''),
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
      reviews: safe.features?.reviews !== false,
      learn: safe.features?.learn !== false,
      finder: safe.features?.finder !== false,
      aurora: safe.features?.aurora !== false,
    },
  };
}


function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function mailTransport() {
  if (!mailConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

function safeHeader(value = '') { return String(value).replace(/[\r\n]+/g, ' ').trim(); }

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function configurationHtml(configuration = {}) {
  const entries = Object.entries(configuration || {}).filter(([, value]) => value !== '' && value != null);
  if (!entries.length) return '<p>No configuration selections were supplied.</p>';
  return `<table cellpadding="7" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:640px">${entries.map(([key, value]) => `<tr><td style="border-bottom:1px solid #e7e0d2;color:#756a5b">${escapeHtml(key)}</td><td style="border-bottom:1px solid #e7e0d2;font-weight:600">${escapeHtml(value)}</td></tr>`).join('')}</table>`;
}

async function sendInquiryEmail(inquiry, settings = {}) {
  const transport = mailTransport();
  if (!transport) return { delivered: false, reason: 'SMTP not configured' };
  const to = process.env.INQUIRY_TO || settings.inquiryEmail || settings.email;
  if (!to) return { delivered: false, reason: 'No enquiry recipient configured' };
  const from = process.env.MAIL_FROM || settings.email || process.env.SMTP_USER;
  const price = inquiry.sourcePrice ? `${inquiry.currency || 'USD'} ${Number(inquiry.sourcePrice).toLocaleString()}` : 'Not supplied';
  const info = await transport.sendMail({
    from, to, replyTo: inquiry.email || undefined,
    subject: safeHeader(`[LuckGem enquiry] ${inquiry.subject}`),
    text: `New LuckGem enquiry ${inquiry.id}\nName: ${inquiry.name}\nEmail: ${inquiry.email || '-'}\nPhone: ${inquiry.phone || '-'}\nAction: ${inquiry.requestedAction}\nReference: ${inquiry.itemId || '-'}\nFixed price: ${price}\n\n${inquiry.message || ''}\n\nConfiguration:\n${Object.entries(inquiry.configuration || {}).map(([key, value]) => `${key}: ${value}`).join('\n')}`,
    html: `<div style="font-family:Arial,sans-serif;color:#231f1a"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#9a7842">LuckGem enquiry</p><h2>${escapeHtml(inquiry.subject)}</h2><p><strong>${escapeHtml(inquiry.name)}</strong><br>${escapeHtml(inquiry.email || '')}<br>${escapeHtml(inquiry.phone || '')}</p><p><strong>Action:</strong> ${escapeHtml(inquiry.requestedAction)}<br><strong>Reference:</strong> ${escapeHtml(inquiry.itemId || '-')}<br><strong>Fixed price:</strong> ${escapeHtml(price)}</p><p>${escapeHtml(inquiry.message || '').replace(/\n/g, '<br>')}</p><h3>Configuration</h3>${configurationHtml(inquiry.configuration)}</div>`,
  });
  let customerMessageId = '';
  if (inquiry.email) {
    const confirmation = await transport.sendMail({
      from, to: inquiry.email, replyTo: to,
      subject: safeHeader(`We received your LuckGem enquiry â€” ${inquiry.id}`),
      text: `Hello ${inquiry.name},\n\nYour LuckGem enquiry has been received. Reference: ${inquiry.id}.\n\nFor custom work, the studio will review the gemstone, dimensions, metal and production requirements before confirming a quotation.\n\n${inquiry.subject}`,
      html: `<div style="font-family:Arial,sans-serif;color:#231f1a;max-width:650px;margin:auto"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#9a7842">LuckGem Â· enquiry received</p><h1 style="font-family:Georgia,serif;font-weight:400">Thank you, ${escapeHtml(inquiry.name)}.</h1><p>Your private enquiry has reached the studio.</p><p><strong>Reference:</strong> ${escapeHtml(inquiry.id)}<br><strong>Subject:</strong> ${escapeHtml(inquiry.subject)}</p><p>For custom work, we review the gemstone, dimensions, metal and production requirements before confirming a quotation.</p></div>`,
    });
    customerMessageId = confirmation.messageId;
  }
  return { delivered: true, messageId: info.messageId, customerMessageId };
}

async function sendQuoteEmail(inquiry, quote, settings = {}) {
  const transport = mailTransport();
  if (!transport) return { delivered: false, reason: 'SMTP not configured' };
  if (!inquiry.email) return { delivered: false, reason: 'Customer email is missing' };
  const from = process.env.MAIL_FROM || settings.email || process.env.SMTP_USER;
  const total = `${quote.currency} ${Number(quote.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const itemLines = (quote.items || []).map((item) => `${item.label}: ${quote.currency} ${Number(item.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`).join('\n');
  const quoteUrl = inquiry.quoteToken && process.env.PUBLIC_SITE_URL ? `${String(process.env.PUBLIC_SITE_URL).replace(/\/$/, '')}/quote/${encodeURIComponent(inquiry.quoteToken)}` : '';
  const itemHtml = (quote.items || []).length ? `<table cellpadding="7" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:640px;margin:18px 0">${quote.items.map((item) => `<tr><td style="border-bottom:1px solid #e7e0d2">${escapeHtml(item.label)}</td><td style="border-bottom:1px solid #e7e0d2;text-align:right">${escapeHtml(quote.currency)} ${Number(item.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td></tr>`).join('')}</table>` : '';
  const info = await transport.sendMail({
    from, to: inquiry.email, replyTo: process.env.INQUIRY_TO || settings.inquiryEmail || settings.email || undefined,
    subject: safeHeader(`Your LuckGem quotation â€” ${inquiry.subject}`),
    text: `Hello ${inquiry.name},

Thank you for your LuckGem enquiry. Your custom quotation is ${total}.
${itemLines ? `\n${itemLines}\n` : ''}${quote.validUntil ? `Valid until: ${quote.validUntil}\n` : ''}${quote.production ? `Production: ${quote.production}\n` : ''}${quote.deposit ? `Deposit: ${quote.deposit}\n` : ''}
${quote.notes || ''}

${quoteUrl ? `\nReview your private quotation: ${quoteUrl}\n` : ''}\nReference: ${inquiry.id}`,
    html: `<div style="font-family:Arial,sans-serif;color:#231f1a;max-width:680px;margin:auto"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#9a7842">LuckGem private quotation</p><h1 style="font-family:Georgia,serif;font-weight:400">${escapeHtml(inquiry.subject)}</h1><p>Hello ${escapeHtml(inquiry.name)},</p><p>Thank you for the brief. The studio has prepared the following quotation for your requested configuration.</p><p style="font-family:Georgia,serif;font-size:34px">${escapeHtml(total)}</p>${itemHtml}${configurationHtml(inquiry.configuration)}<p><strong>Production:</strong> ${escapeHtml(quote.production || 'Confirmed after approval')}<br><strong>Deposit:</strong> ${escapeHtml(quote.deposit || 'Confirmed with the quotation')}<br><strong>Valid until:</strong> ${escapeHtml(quote.validUntil || 'Please confirm with the studio')}</p><p>${escapeHtml(quote.notes || '').replace(/\n/g, '<br>')}</p>${quoteUrl ? `<p><a href="${escapeHtml(quoteUrl)}" style="display:inline-block;padding:12px 18px;background:#a78349;color:#fff;text-decoration:none">Review private quotation</a></p>` : ''}<p style="color:#756a5b">Reference ${escapeHtml(inquiry.id)}</p></div>`,
  });
  return { delivered: true, messageId: info.messageId };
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

function normalizeOwnedGallery(record) {
  const next = { ...record };
  const image = typeof next.image === 'string' ? next.image.trim() : '';
  const gallery = Array.isArray(next.gallery) ? next.gallery.map((value) => String(value || '').trim()).filter(Boolean) : [];
  const unique = [...new Set([image, ...gallery].filter(Boolean))].slice(0, 16);
  next.gallery = unique;
  if (!image && unique[0]) next.image = unique[0];
  return next;
}

function normalizeCollectionRecord(collection, body, existing = {}) {
  const record = normalizeRecord(body, existing);
  if (collection === 'products' || collection === 'gems') return normalizeOwnedGallery(record);
  return record;
}

function ownedGalleryConflict(collection, record, list = []) {
  if (!['products', 'gems'].includes(collection)) return '';
  const urls = new Set([record.image, ...(record.gallery || [])].filter(Boolean));
  for (const other of list) {
    if (!other || other.id === record.id) continue;
    const otherUrls = [other.image, ...(Array.isArray(other.gallery) ? other.gallery : [])].filter(Boolean);
    const collision = otherUrls.find((url) => urls.has(url));
    if (collision) return `This media URL is already assigned to ${other.title || other.name || other.id}. Product and gemstone galleries must contain only media for their own exact reference.`;
  }
  return '';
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


function publicOrigin(req) {
  const configured = String(process.env.PUBLIC_SITE_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  return `${req.protocol}://${req.get('host')}`;
}

function xmlEscape(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]));
}

app.get('/robots.txt', (req, res) => {
  const origin = publicOrigin(req);
  res.type('text/plain').send(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/admin
Sitemap: ${origin}/sitemap.xml
`);
});

app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const origin = publicOrigin(req);
    const [products, gems, journeys, posts, certificationTopics] = await Promise.all(['products','gems','journeys','posts','certificationTopics'].map((name) => readJson(name)));
    const urls = new Set(['/', '/designs', '/gemstones', '/create', '/occasions', '/learn', '/learn/certification', '/journeys', '/journal', '/about', '/craft', '/aftercare', '/contact']);
    for (const item of products.filter((item) => item.published)) urls.add(`/designs/${encodeURIComponent(item.slug || item.id)}`);
    for (const item of gems.filter((item) => item.published)) urls.add(`/gemstones/${encodeURIComponent(item.slug || item.id)}`);
    for (const item of journeys.filter((item) => item.published)) urls.add(`/journeys/${encodeURIComponent(item.id)}`);
    for (const item of posts.filter((item) => item.published)) urls.add(`/journal/${encodeURIComponent(item.slug || item.id)}`);
    for (const item of certificationTopics.filter((item) => item.published !== false)) urls.add(`/learn/certification/${encodeURIComponent(item.slug || item.id)}`);
    const body = [...urls].map((pathname) => `<url><loc>${xmlEscape(`${origin}${pathname}`)}</loc></url>`).join('');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
  } catch (error) { next(error); }
});

app.get('/api/health', async (_req, res) => {
  const settings = publicSettings(await readJson('settings').catch(() => ({})));
  res.json({ ok: true, service: 'luckgem-cms', version: '2.1.0', journeysEnabled: settings.features.journeys, mailConfigured: mailConfigured(), time: new Date().toISOString() });
});

app.get('/api/content', async (_req, res, next) => {
  try {
    const [products, gems, journeys, stories, posts, pages, reviews, certifications, certificationTopics, settings] = await Promise.all([
      readJson('products'), readJson('gems'), readJson('journeys'), readJson('stories'), readJson('posts'), readJson('pages'), readJson('reviews'), readJson('certifications'), readJson('certificationTopics'), readJson('settings'),
    ]);
    const safe = publicSettings(settings);
    res.json({
      products: safe.features.products ? products.filter((x) => x.published) : [],
      gems: safe.features.gems ? gems.filter((x) => x.published) : [],
      journeys: safe.features.journeys ? journeys.filter((x) => x.published) : [],
      stories: stories.filter((x) => x.published),
      posts: safe.features.journal ? posts.filter((x) => x.published) : [],
      pages: pages.filter((x) => x.published),
      reviews: safe.features.reviews ? reviews.filter((x) => x.published && (Number(x.rating) > 0 || Number(x.recommendationPercent) > 0)) : [],
      certifications: certifications.filter((x) => x.published !== false).sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),
      certificationTopics: certificationTopics.filter((x) => x.published !== false).sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),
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


function auroraWords(value = '') {
  const stop = new Set(['the','and','for','with','that','this','what','which','from','your','about','have','does','can','you','are','our','how','find','show','tell','want']);
  return String(value).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((word) => word.length > 2 && !stop.has(word));
}

function auroraScore(queryWords, text) {
  const haystack = String(text || '').toLowerCase();
  return queryWords.reduce((score, word) => score + (haystack.includes(word) ? (haystack.includes(` ${word} `) ? 4 : 2) : 0), 0);
}

const groqModel = () => String(process.env.GROQ_MODEL || 'qwen/qwen3.6-27b').trim();
const groqConfigured = () => Boolean(String(process.env.GROQ_API_KEY || '').trim());

function auroraActionFromIntent(intent, contextPath = '/') {
  if (intent === 'finder') return { label: 'Open Jewellery Finder', type: 'finder' };
  if (intent === 'inquiry') return { label: 'Start a private enquiry', type: 'inquiry' };
  if (intent === 'browse_jewellery') return { label: 'Browse jewellery', type: 'link', url: '/designs' };
  if (intent === 'browse_gemstones') return { label: 'Browse gemstones', type: 'link', url: '/gemstones' };
  if (intent === 'learn') return { label: 'Explore gemstone guidance', type: 'link', url: '/learn' };
  if (intent === 'customize_current' && String(contextPath).startsWith('/designs/')) return { label: 'Customize this piece', type: 'link', url: contextPath };
  return null;
}

async function groqAuroraCompletion({ message, context, history, candidateRows }) {
  if (!groqConfigured()) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Math.max(2500, Number(process.env.GROQ_TIMEOUT_MS || 12000)));
  const system = `You are Aurora, the calm, concise AI jewellery companion for LuckGem, a Sri Lankan gemstone and bespoke jewellery studio.

Your job is to help a shopper discover real LuckGem jewellery and gemstones, understand site guidance, prepare customization decisions, and move toward a private enquiry when appropriate.

STRICT GROUNDING RULES:
- Use only the published LuckGem records and site facts supplied in the request.
- Never invent a product, gemstone, price, certification, origin, treatment, availability, review, policy, lead time, or URL.
- A listed product price applies only to the published specification. If the shopper changes stone, carat direction, metal, setting, band, sizing, engraving or other specification, explain that the studio confirms a custom quote.
- Treat gemstone origin and treatment as documented fields, never as something inferred from appearance.
- If the information is not in the supplied context, say that the studio should confirm it.
- Keep the tone warm, elegant, practical and human. Avoid generic AI language and excessive enthusiasm.
- Keep the answer normally under 120 words.

Return ONLY valid JSON with this exact shape:
{"answer":"...","result_ids":["R1"],"action_intents":["finder"],"suggestions":["..."]}
Allowed action_intents: finder, inquiry, browse_jewellery, browse_gemstones, learn, customize_current.
Use only result_ids present in AVAILABLE_RECORDS. Use at most 5 result_ids, 3 actions and 4 short suggestions.`;

  const siteFacts = {
    customization: 'Customization is performed from a jewellery product or gemstone-led enquiry. The published specification may have a fixed price; changed specifications require a studio quote.',
    education: 'LuckGem gemstone education uses the 4Cs plus Treatment, Origin and Certification.',
    reviews: 'The site review system can connect Google and Trustpilot. Any record explicitly marked Sample review is demo content, not a verified customer review.',
    handoff: 'Private enquiries are stored in the LuckGem admin workflow and can be handled by email/quotation.',
  };

  const messages = [
    { role: 'system', content: system },
    ...history.slice(-6).map((item) => ({ role: item.role === 'aurora' ? 'assistant' : 'user', content: item.text })),
    {
      role: 'user',
      content: JSON.stringify({
        CURRENT_PAGE: context || { path: '/', search: '' },
        SITE_FACTS: siteFacts,
        AVAILABLE_RECORDS: candidateRows.map((row) => ({
          id: row.key,
          type: row.item.type,
          title: row.item.title,
          meta: row.item.meta || '',
          url: row.item.url,
          facts: String(row.item.grounding || '').slice(0, 850),
        })),
        SHOPPER_MESSAGE: message,
      }),
    },
  ];

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${String(process.env.GROQ_API_KEY).trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: groqModel(),
        messages,
        temperature: 0.25,
        top_p: 0.9,
        max_completion_tokens: 700,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const groqMessage = payload?.error?.message || `Groq request failed with HTTP ${response.status}`;
      throw new Error(groqMessage);
    }
    const content = payload?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Groq returned an empty Aurora response.');
    const parsed = groqAuroraOutputSchema.parse(JSON.parse(content));
    return { ...parsed, model: payload?.model || groqModel() };
  } finally {
    clearTimeout(timeout);
  }
}

async function testGroqConnection() {
  if (!groqConfigured()) throw new Error('GROQ_API_KEY is not configured.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Math.max(2500, Number(process.env.GROQ_TIMEOUT_MS || 12000)));
  try {
    const response = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${String(process.env.GROQ_API_KEY).trim()}`, 'Content-Type': 'application/json' },
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload?.error?.message || `Groq model check failed with HTTP ${response.status}`);
    const modelIds = Array.isArray(payload?.data) ? payload.data.map((item) => item?.id).filter(Boolean) : [];
    return { model: groqModel(), available: modelIds.includes(groqModel()), models: modelIds.length };
  } finally { clearTimeout(timeout); }
}

app.get('/api/aurora/status', (_req, res) => {
  res.json({ provider: groqConfigured() ? 'groq' : 'local-fallback', configured: groqConfigured(), model: groqConfigured() ? groqModel() : null });
});

app.post('/api/aurora', auroraLimiter, async (req, res, next) => {
  try {
    const { message, context, history = [] } = auroraSchema.parse(req.body);
    const [products, gems, posts, pages, settings] = await Promise.all([
      readJson('products'), readJson('gems'), readJson('posts'), readJson('pages'), readJson('settings'),
    ]);
    const safe = publicSettings(settings);
    if (safe.features.aurora === false) return res.status(404).json({ error: 'Aurora AI is disabled.' });

    const conversation = [...history.map((item) => item.text), message].join(' ');
    const lower = conversation.toLowerCase();
    const words = auroraWords(conversation);
    const candidates = [];

    const budgetMatch = lower.match(/(?:under|below|up to|budget(?: is| of)?|around)\s*(?:usd|\$)?\s*([0-9][0-9,]*)/i);
    const budget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : 0;
    const wantsEngagement = /engagement|proposal|propose/.test(lower);
    const wantsWedding = /wedding|bridal|marriage/.test(lower);
    const wantsRing = /\bring\b|rings/.test(lower);
    const wantsPendant = /pendant|necklace/.test(lower);
    const wantsEarrings = /earring|stud|hoop/.test(lower);
    const wantsBlue = /blue|royal blue|cornflower/.test(lower);
    const wantsPink = /pink|padparadscha/.test(lower);
    const wantsRuby = /ruby|red stone/.test(lower);
    const wantsSapphire = /sapphire|ceylon/.test(lower);

    for (const item of products.filter((item) => item.published)) {
      const text = [item.title,item.category,item.gemstone,item.description,item.longDescription,item.shape,item.setting,item.metal,item.origin,item.treatment,item.colour].filter(Boolean).join(' ');
      let score = auroraScore(words, text) + (item.featured ? 1 : 0);
      const category = String(item.category || '').toLowerCase();
      const itemText = text.toLowerCase();
      if (wantsEngagement && /engagement/.test(category + ' ' + itemText)) score += 8;
      if (wantsWedding && /wedding|band/.test(category + ' ' + itemText)) score += 7;
      if (wantsRing && /ring/.test(category + ' ' + itemText)) score += 5;
      if (wantsPendant && /pendant|necklace/.test(category + ' ' + itemText)) score += 5;
      if (wantsEarrings && /earring|stud|hoop/.test(category + ' ' + itemText)) score += 5;
      if (wantsBlue && /blue|cornflower|royal/.test(itemText)) score += 6;
      if (wantsPink && /pink|padparadscha/.test(itemText)) score += 6;
      if (wantsRuby && /ruby/.test(itemText)) score += 7;
      if (wantsSapphire && /sapphire/.test(itemText)) score += 6;
      const price = Number(item.price || 0);
      if (budget && price > 0) score += price <= budget ? 5 : -6;
      candidates.push({ type: 'Jewellery', id: item.id, title: item.title, url: `/designs/${encodeURIComponent(item.slug || item.id)}`, image: item.image, meta: [item.gemstone,item.shape, price ? `${item.currency || 'USD'} ${price.toLocaleString()}` : item.productStatus].filter(Boolean).join(' Â· '), grounding: text, score });
    }
    for (const item of gems.filter((item) => item.published)) {
      const text = [item.name,item.species,item.variety,item.colour,item.shape,item.origin,item.treatment,item.description,item.clarity].filter(Boolean).join(' ');
      let score = auroraScore(words, text) + (item.featured ? 1 : 0);
      const itemText = text.toLowerCase();
      if (wantsBlue && /blue|cornflower|royal/.test(itemText)) score += 7;
      if (wantsPink && /pink|padparadscha/.test(itemText)) score += 7;
      if (wantsRuby && /ruby/.test(itemText)) score += 8;
      if (wantsSapphire && /sapphire/.test(itemText)) score += 7;
      const price = Number(item.price || 0);
      if (budget && price > 0) score += price <= budget ? 4 : -5;
      candidates.push({ type: 'Gemstone', id: item.id, title: item.name, url: `/gemstones/${encodeURIComponent(item.slug || item.id)}`, image: item.image, meta: [item.carat ? `${item.carat} ct` : '',item.shape,item.origin].filter(Boolean).join(' Â· '), grounding: text, score });
    }
    for (const item of posts.filter((item) => item.published)) {
      const text = [item.title,item.category,item.excerpt,...(Array.isArray(item.body) ? item.body : [])].filter(Boolean).join(' ');
      candidates.push({ type: 'Guide', id: item.id, title: item.title, url: `/journal/${encodeURIComponent(item.slug || item.id)}`, image: item.image, meta: [item.category,item.readTime].filter(Boolean).join(' Â· '), grounding: text, score: auroraScore(words, text) });
    }
    for (const item of pages.filter((item) => item.published)) {
      const text = [item.title,item.hero,...(Array.isArray(item.body) ? item.body : [])].filter(Boolean).join(' ');
      candidates.push({ type: 'Site guide', id: item.id, title: item.title, url: `/${encodeURIComponent(item.slug)}`, image: item.image, meta: 'LuckGem information', grounding: text, score: auroraScore(words, text) });
    }

    const rankedCandidates = candidates.slice().sort((a, b) => b.score - a.score);
    const positiveCandidates = rankedCandidates.filter((item) => item.score > 0);
    const matches = positiveCandidates.slice(0, 5).map(({ score, grounding, ...item }) => item);
    const actions = [];
    const suggestions = [];
    let answer = '';

    if (/speak|human|studio|call|contact|consult/.test(message.toLowerCase())) {
      answer = 'I can hand this over to the LuckGem studio. Your best next step is a private enquiry, where you can include the occasion, budget, preferred stone and timing.';
      actions.push({ label: 'Start a private enquiry', type: 'inquiry' });
      suggestions.push('What should I include in my enquiry?', 'Can I customize an existing piece?');
    } else if (/customi[sz]|bespoke|change.*(stone|metal|setting)|quote/.test(lower)) {
      answer = 'Customization happens inside each jewellery product. Keep the published specification for its listed price, or change the stone, carat direction, metal, setting, band, size or engraving and send that exact configuration to the studio for a private quote.';
      actions.push({ label: 'Browse customizable jewellery', type: 'link', url: '/designs' });
      actions.push({ label: 'Ask the studio', type: 'inquiry' });
      suggestions.push('Show me sapphire rings', 'What affects a custom quote?', 'Can I use my own gemstone?');
    } else if (/budget|under|below|up to|around \$|\$[0-9]/.test(lower) && matches.length) {
      answer = budget ? `I used your approximate budget of ${budget.toLocaleString()} and the rest of your description to rank the closest published options. Prices shown are for the listed specification; custom changes are quoted separately.` : 'I ranked the closest published options using the budget language in your request.';
      actions.push({ label: 'Open guided finder', type: 'finder' });
      suggestions.push('Show me something more minimal', 'Show me a larger stone', 'What can I customize?');
    } else if (/heated|unheated|treatment/.test(lower)) {
      answer = 'LuckGem keeps gemstone treatment visible on each stone and jewellery record. â€œHeatedâ€ means heat treatment has been disclosed for that gemstone. Treatment can affect rarity and value, so the final stone and any laboratory report should be confirmed before purchase.';
      actions.push({ label: 'Read gemstone guidance', type: 'link', url: '/learn#plus-three' });
      suggestions.push('What does unheated mean?', 'How does origin affect value?', 'Show me sapphires');
    } else if (/origin|ceylon|sri lanka/.test(lower)) {
      answer = 'LuckGem treats origin as documented information rather than something inferred from appearance. Sri Lankan / Ceylon origin wording and laboratory origin opinions, where available, stay attached to the gemstone record.';
      suggestions.push('Show me Ceylon sapphires', 'Explain treatment', 'What should a gem report include?');
    } else if (/size|ring size|resize/.test(lower)) {
      answer = 'Ring sizing and resize options depend on the design. Open the product you like to see its available size choices; custom sizes can be carried into the quote request for the studio to confirm.';
      actions.push({ label: 'Browse rings', type: 'link', url: '/designs?q=ring' });
      suggestions.push('How do I measure ring size?', 'Can every ring be resized?');
    } else if (/review|trustpilot|google/.test(lower)) {
      answer = 'LuckGemâ€™s review layer supports Google, Trustpilot and regional review sources. Any cards marked â€œSample reviewâ€ are temporary demo content and should be replaced or unpublished when verified review connections are ready.';
      suggestions.push('How do I contact the studio?', 'Show me jewellery');
    } else if (matches.length) {
      answer = `I found ${matches.length} relevant published ${matches.length === 1 ? 'result' : 'results'} based on what you told me. Iâ€™m ranking actual LuckGem catalogue and guidance records rather than inventing products.`;
      if (matches.some((item) => item.type === 'Jewellery')) actions.push({ label: 'Use guided finder', type: 'finder' });
      suggestions.push('Narrow this by budget', 'Show me a different gemstone', 'Can I customize these?');
    } else {
      answer = 'I do not have a confident published match yet. Tell me the occasion, jewellery type, gemstone or colour, and an approximate budget if you have one. I can then narrow the catalogue or hand the brief to the studio.';
      actions.push({ label: 'Open Jewellery Finder', type: 'finder' });
      suggestions.push('Engagement ring under $3,000', 'Blue sapphire in yellow gold', 'Gift for an anniversary', 'I have my own stone');
    }

    if (context?.path?.startsWith('/designs/') && !actions.some((item) => item.type === 'inquiry')) {
      actions.push({ label: 'Customize this piece', type: 'link', url: context.path });
    }

    const fallbackResponse = { answer, matches, actions: actions.slice(0, 3), suggestions: suggestions.slice(0, 4), provider: 'local-fallback', model: null };
    if (!groqConfigured()) return res.json(fallbackResponse);

    const currentPath = context?.path || '/';
    const currentRecord = rankedCandidates.find((item) => item.url === currentPath);
    const seedCandidates = positiveCandidates.length ? positiveCandidates : rankedCandidates.filter((item) => ['Jewellery', 'Gemstone', 'Guide', 'Site guide'].includes(item.type));
    const orderedCandidates = currentRecord ? [currentRecord, ...seedCandidates.filter((item) => item !== currentRecord)] : seedCandidates;
    const candidateRows = orderedCandidates.slice(0, 12).map((item, index) => ({ key: `R${index + 1}`, item }));
    try {
      const groq = await groqAuroraCompletion({ message, context, history, candidateRows });
      if (!groq) return res.json(fallbackResponse);
      const byKey = new Map(candidateRows.map((row) => [row.key, row.item]));
      const groqMatches = groq.result_ids.map((key) => byKey.get(key)).filter(Boolean).map(({ score, grounding, ...item }) => item);
      const groqActions = groq.action_intents.map((intent) => auroraActionFromIntent(intent, context?.path || '/')).filter(Boolean);
      return res.json({
        answer: groq.answer,
        matches: groqMatches,
        actions: groqActions.slice(0, 3),
        suggestions: groq.suggestions.slice(0, 4),
        provider: 'groq',
        model: groq.model,
      });
    } catch (groqError) {
      console.error('[Aurora/Groq]', groqError?.message || groqError);
      return res.json({ ...fallbackResponse, fallbackReason: 'groq-unavailable' });
    }
  } catch (error) { next(error); }
});

app.post('/api/inquiries', inquiryLimiter, async (req, res, next) => {
  try {
    const parsed = inquirySchema.parse(req.body);
    const inquiries = await readJson('inquiries');
    const item = { id: `LGQ-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${nanoid(6).toUpperCase()}`, ...parsed, status: 'new', mailStatus: 'pending', createdAt: new Date().toISOString(), userAgent: req.get('user-agent') || '' };
    inquiries.unshift(item);
    await atomicWrite('inquiries', inquiries.slice(0, 5000));
    const settings = await readJson('settings').catch(() => ({}));
    let mail = { delivered: false, reason: 'Email delivery not attempted' };
    try { mail = await sendInquiryEmail(item, settings); }
    catch (mailError) { mail = { delivered: false, reason: mailError?.message || 'Email delivery failed' }; }
    item.mailStatus = mail.delivered ? 'sent' : 'stored-only';
    item.mailDetail = mail.delivered ? mail.messageId : mail.reason;
    const latestInquiries = await readJson('inquiries');
    const savedIndex = latestInquiries.findIndex((entry) => entry.id === item.id);
    if (savedIndex >= 0) latestInquiries[savedIndex] = item;
    await atomicWrite('inquiries', latestInquiries.slice(0, 5000));
    res.status(201).json({ ok: true, id: item.id, mail });
  } catch (error) { next(error); }
});


app.get('/api/quotes/:token', async (req, res, next) => {
  try {
    const token = String(req.params.token || '');
    if (token.length < 16) return res.status(404).json({ error: 'Quotation not found.' });
    const inquiry = (await readJson('inquiries')).find((item) => item.quoteToken === token && item.quote);
    if (!inquiry) return res.status(404).json({ error: 'Quotation not found.' });
    res.json({
      id: inquiry.id,
      name: inquiry.name,
      subject: inquiry.subject,
      itemId: inquiry.itemId,
      itemType: inquiry.itemType,
      configuration: inquiry.configuration || {},
      sourcePrice: inquiry.sourcePrice,
      currency: inquiry.currency,
      status: inquiry.status,
      quote: inquiry.quote,
      createdAt: inquiry.createdAt,
      updatedAt: inquiry.updatedAt,
    });
  } catch (error) { next(error); }
});

app.post('/api/quotes/:token/accept', inquiryLimiter, async (req, res, next) => {
  try {
    const token = String(req.params.token || '');
    const list = await readJson('inquiries');
    const index = list.findIndex((item) => item.quoteToken === token && item.quote);
    if (index < 0) return res.status(404).json({ error: 'Quotation not found.' });
    if (['closed', 'complete'].includes(list[index].status)) return res.status(409).json({ error: 'This quotation is no longer open.' });
    list[index] = { ...list[index], status: 'accepted', quoteAcceptedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    await atomicWrite('inquiries', list);
    res.json({ ok: true, id: list[index].id, status: list[index].status });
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
      const record = normalizeCollectionRecord(collection, body);
      if (list.some((item) => item.id === record.id)) return res.status(409).json({ error: 'A record with that id already exists.' });
      const mediaConflict = ownedGalleryConflict(collection, record, list);
      if (mediaConflict) return res.status(400).json({ error: mediaConflict });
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
      const nextRecord = normalizeCollectionRecord(collection, { ...body, id: req.params.id }, list[index]);
      const mediaConflict = ownedGalleryConflict(collection, nextRecord, list);
      if (mediaConflict) return res.status(400).json({ error: mediaConflict });
      list[index] = nextRecord;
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
    const saved = await persistUpload(req.file);
    const media = await readJson('media');
    const record = {
      id: nanoid(10), filename: saved.filename, url: `/uploads/${saved.filename}`,
      type: req.file.mimetype.startsWith('video/') ? 'video' : 'image', title: req.body.title || req.file.originalname,
      alt: req.body.alt || '', size: saved.size, originalSize: saved.originalSize, optimized: saved.optimized,
      width: saved.width || null, height: saved.height || null, createdAt: new Date().toISOString(),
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


app.post('/api/admin/inquiries/:id/quote', requireAdmin, async (req, res, next) => {
  try {
    const quote = quoteSchema.parse(req.body);
    const list = await readJson('inquiries');
    const index = list.findIndex((item) => item.id === req.params.id);
    if (index < 0) return res.status(404).json({ error: 'Inquiry not found.' });
    const settings = await readJson('settings').catch(() => ({}));
    const quoteRecord = { ...quote, createdAt: new Date().toISOString() };
    const quoteToken = list[index].quoteToken || nanoid(28);
    list[index] = { ...list[index], quoteToken };
    let mail = { delivered: false, reason: 'Email delivery not attempted' };
    try { mail = await sendQuoteEmail(list[index], quoteRecord, settings); }
    catch (mailError) { mail = { delivered: false, reason: mailError?.message || 'Email delivery failed' }; }
    list[index] = { ...list[index], status: mail.delivered ? 'quote-sent' : 'quote-ready', quote: quoteRecord, quoteMailStatus: mail.delivered ? 'sent' : 'not-sent', quoteMailDetail: mail.delivered ? mail.messageId : mail.reason, updatedAt: new Date().toISOString() };
    await atomicWrite('inquiries', list);
    res.json({ inquiry: list[index], mail });
  } catch (error) { next(error); }
});

app.post('/api/admin/aurora/test', requireAdmin, async (_req, res, next) => {
  try {
    const result = await testGroqConnection();
    if (!result.available) return res.status(400).json({ error: `Groq is reachable, but model ${result.model} is not available to this account.` });
    res.json({ ok: true, provider: 'groq', model: result.model, availableModels: result.models });
  } catch (error) { next(error); }
});

app.post('/api/admin/email/test', requireAdmin, async (req, res, next) => {
  try {
    const settings = await readJson('settings').catch(() => ({}));
    const transport = mailTransport();
    if (!transport) return res.status(400).json({ error: 'SMTP is not configured. Add SMTP_HOST, SMTP_USER and SMTP_PASS to .env.' });
    const to = String(req.body?.to || process.env.INQUIRY_TO || settings.inquiryEmail || settings.email || '').trim();
    if (!to) return res.status(400).json({ error: 'No test recipient is configured.' });
    const info = await transport.sendMail({ from: process.env.MAIL_FROM || settings.email || process.env.SMTP_USER, to, subject: 'LuckGem email test', text: 'LuckGem enquiry email delivery is connected.' });
    res.json({ ok: true, messageId: info.messageId, to });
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
    dimensions: match(/([0-9]+(?:\.[0-9]+)?\s*[Ã—x]\s*[0-9]+(?:\.[0-9]+)?(?:\s*[Ã—x]\s*[0-9]+(?:\.[0-9]+)?)?\s*mm)/i),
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
    reviewStatus: 'needs-review', reviewDecision: 'unreviewed',
    mediaRights: source.authorized ? 'supplier-approved' : 'internal-reference',
    rightsConfirmed: Boolean(source.authorized), referenceOnly: !source.authorized, publishable: false,
  };
}



async function discoverSourceProductUrls(source, limit = 3, offset = 0) {
  const explicit = Array.isArray(source.productUrls) ? source.productUrls.filter(Boolean) : [];
  if (explicit.length) return explicit.slice(offset, offset + limit);
  if (source.privateResearchEnabled === false) return [];

  const base = new URL(source.baseUrl);
  const candidates = [`${base.origin}/sitemap.xml`, `${base.origin}/sitemap_index.xml`, `${base.origin}/product-sitemap.xml`];
  const seen = new Set();
  const productUrls = [];
  const targetCount = offset + limit;

  async function readSitemap(url, depth = 0) {
    if (depth > 3 || seen.has(url) || productUrls.length >= targetCount) return;
    seen.add(url);
    try {
      const xml = await fetchText(url, 12_000);
      const locations = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map((match) => match[1].trim());
      for (const location of locations) {
        if (productUrls.length >= targetCount) break;
        let parsed;
        try { parsed = new URL(location); } catch { continue; }
        if (parsed.hostname.replace(/^www\./, '') !== base.hostname.replace(/^www\./, '')) continue;
        if (/sitemap/i.test(parsed.pathname)) await readSitemap(parsed.href, depth + 1);
        else {
          const hints = Array.isArray(source.productPathHints) && source.productPathHints.length
            ? source.productPathHints
            : ['product', 'products', 'shop', 'jewellery', 'jewelry', 'ring', 'gem', 'sapphire'];
          if (hints.some((hint) => parsed.pathname.toLowerCase().includes(String(hint).toLowerCase()))) productUrls.push(parsed.href);
        }
      }
    } catch {}
  }

  for (const candidate of candidates) {
    await readSitemap(candidate);
    if (productUrls.length >= targetCount) break;
  }
  return [...new Set(productUrls)].slice(0, limit);
}


async function refreshReviewRecord(record) {
  if (record.provider === 'google') {
    const key = process.env.GOOGLE_PLACES_API_KEY;
    const placeId = record.externalId || process.env.GOOGLE_PLACE_ID;
    if (!key || !placeId) throw new Error('Google Places API key and Place ID are required.');
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'displayName,rating,userRatingCount,googleMapsUri' },
    });
    if (!response.ok) throw new Error(`Google Places returned ${response.status}.`);
    const data = await response.json();
    return { ...record, label: data.displayName?.text || record.label || 'Google Reviews', rating: Number(data.rating || 0), reviewCount: Number(data.userRatingCount || 0), profileUrl: data.googleMapsUri || record.profileUrl || '', lastSyncedAt: new Date().toISOString() };
  }
  if (record.provider === 'trustpilot') {
    const key = process.env.TRUSTPILOT_API_KEY;
    const businessUnitId = record.externalId || process.env.TRUSTPILOT_BUSINESS_UNIT_ID;
    if (!key || !businessUnitId) throw new Error('Trustpilot API key and Business Unit ID are required.');
    const response = await fetch(`https://api.trustpilot.com/v1/business-units/${encodeURIComponent(businessUnitId)}`, { headers: { apikey: key } });
    if (!response.ok) throw new Error(`Trustpilot returned ${response.status}.`);
    const data = await response.json();
    return { ...record, label: data.displayName || record.label || 'Trustpilot', rating: Number(data.score?.trustScore || data.score?.stars || 0), reviewCount: Number(data.numberOfReviews?.total || 0), profileUrl: record.profileUrl || data.websiteUrl || '', lastSyncedAt: new Date().toISOString() };
  }
  return record;
}

app.post('/api/admin/reviews/refresh', requireAdmin, async (req, res, next) => {
  try {
    const reviews = await readJson('reviews');
    const requestedId = String(req.body?.id || '');
    const results = [];
    for (let index = 0; index < reviews.length; index += 1) {
      if (requestedId && reviews[index].id !== requestedId) continue;
      if (!['google', 'trustpilot'].includes(reviews[index].provider)) continue;
      try {
        reviews[index] = await refreshReviewRecord(reviews[index]);
        results.push({ id: reviews[index].id, ok: true, rating: reviews[index].rating, reviewCount: reviews[index].reviewCount });
      } catch (error) {
        results.push({ id: reviews[index].id, ok: false, error: error?.message || 'Refresh failed' });
      }
    }
    await atomicWrite('reviews', reviews);
    res.json({ ok: results.some((item) => item.ok), results });
  } catch (error) { next(error); }
});

app.post('/api/admin/imports/sync', requireAdmin, async (req, res, next) => {
  try {
    const perSource = Math.max(1, Math.min(100, Number(req.body?.perSource || 20)));
    const requestedSourceId = String(req.body?.sourceId || '');
    const resetCursor = Boolean(req.body?.resetCursor);
    const allSources = await readJson('sources');
    const sources = allSources.filter((source) => source.enabled && source.privateResearchEnabled !== false && (!requestedSourceId || source.id === requestedSourceId));
    if (!sources.length) return res.json({ ok: true, imported: 0, results: [], message: 'No enabled private-research source was found.' });

    const imports = await readJson('imports');
    const results = [];
    let importedCount = 0;
    for (const source of sources) {
      const sourceIndex = allSources.findIndex((item) => item.id === source.id);
      const cursor = resetCursor ? 0 : Math.max(0, Number(source.syncCursor || 0));
      const urls = await discoverSourceProductUrls(source, perSource, cursor);
      let sourceCount = 0;
      const errors = [];
      for (const url of urls) {
        try {
          const record = await extractProduct(url, source);
          const existing = imports.findIndex((item) => item.sourceUrl === record.sourceUrl);
          if (existing >= 0) imports[existing] = { ...imports[existing], ...record, id: imports[existing].id, reviewDecision: imports[existing].reviewDecision || record.reviewDecision, mediaRights: imports[existing].mediaRights || record.mediaRights, rightsConfirmed: Boolean(imports[existing].rightsConfirmed) };
          else imports.unshift(record);
          sourceCount += 1; importedCount += 1;
          await new Promise((resolve) => setTimeout(resolve, 350));
        } catch (error) { errors.push({ url, error: error?.message || 'Import failed' }); }
      }
      const cycleComplete = urls.length < perSource;
      if (sourceIndex >= 0) allSources[sourceIndex] = {
        ...allSources[sourceIndex],
        syncCursor: cycleComplete ? 0 : cursor + urls.length,
        lastResearchSyncAt: new Date().toISOString(),
        lastResearchBatchSize: urls.length,
        lastResearchCycleComplete: cycleComplete,
      };
      results.push({ sourceId: source.id, sourceName: source.name, imported: sourceCount, checked: urls.length, cursor, nextCursor: cycleComplete ? 0 : cursor + urls.length, cycleComplete, errors });
    }
    await atomicWrite('imports', imports.slice(0, 10_000));
    await atomicWrite('sources', allSources);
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
    const product = normalizeCollectionRecord('products', {
      id: `design-${nanoid(9)}`, title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90),
      category: req.body?.category || 'Design Inspiration', label: 'Made to order', image: req.body?.image || imported.imageUrl,
      gallery: req.body?.gallery || [req.body?.image || imported.imageUrl].filter(Boolean),
      gemstone: imported.specs?.gemstone || 'Selected to brief', carat: imported.specs?.carat || 'Confirmed during sourcing',
      shape: imported.specs?.shape || 'Custom', treatment: imported.specs?.treatment || 'Disclosed per selected stone',
      dimensions: imported.specs?.dimensions || '', metal: imported.specs?.metal || 'Selected to brief',
      description: req.body?.description || 'A made-to-order LuckGem interpretation developed around the selected gemstone, wearer and production brief.',
      longDescription: req.body?.longDescription || '', production: '4â€“8 weeks after design approval',
      sku: `LG-JWL-${Date.now().toString().slice(-6)}`, price: 0, currency: 'USD', productStatus: 'made-to-order', quantity: 0, customizable: true,
      metalOptions: ['18K Yellow Gold','18K White Gold','18K Rose Gold','Platinum'], gemstoneOptions: [imported.specs?.gemstone || 'Selected to brief','Natural Ceylon sapphire','Ruby','Spinel','Diamond'],
      shapeOptions: [imported.specs?.shape || 'Custom','Oval','Round','Cushion','Pear','Emerald','Radiant'], caratOptions: ['0.75â€“1.00 ct','1.00â€“1.50 ct','1.50â€“2.00 ct','2.00â€“3.00 ct','3.00 ct+'],
      settingOptions: ['Original direction','Solitaire','Halo','Hidden halo','Bezel','Three stone'], bandOptions: ['Original direction','Plain','PavÃ©','Knife edge','Tapered'], ringSizeOptions: ['US 5','US 5.5','US 6','US 6.5','US 7','US 7.5','US 8','Custom size'], engravingAvailable: true,
      customOptions: ['Gemstone', 'Metal', 'Setting profile', 'Engraving'],
      sourceImportId: imported.id, mediaRights, rightsConfirmed: true, published: false, featured: false,
    });
    const mediaConflict = ownedGalleryConflict('products', product, products);
    if (mediaConflict) return res.status(400).json({ error: mediaConflict });
    products.unshift(product);
    await atomicWrite('products', products);
    res.status(201).json(product);
  } catch (error) { next(error); }
});

async function publicRouteExists(pathname) {
  const cleanPath = decodeURIComponent(String(pathname || '/').split('?')[0]).replace(/\/+$/, '') || '/';
  const staticRoutes = new Set(['/', '/designs', '/gemstones', '/journeys', '/about', '/craft', '/aftercare', '/journal', '/create', '/occasions', '/learn', '/contact', '/learn/certification']);
  if (staticRoutes.has(cleanPath) || cleanPath === '/admin' || cleanPath.startsWith('/admin/')) return true;
  const matchers = [
    ['/designs/', 'products'], ['/gemstones/', 'gems'], ['/journeys/', 'journeys'], ['/journal/', 'posts'], ['/learn/certification/', 'certificationTopics'],
  ];
  for (const [prefix, collection] of matchers) {
    if (!cleanPath.startsWith(prefix)) continue;
    const key = cleanPath.slice(prefix.length);
    if (!key) return false;
    const list = await readJson(collection);
    return list.some((item) => item.published && (item.id === key || item.slug === key));
  }
  if (cleanPath.startsWith('/quote/')) {
    const token = cleanPath.slice('/quote/'.length);
    if (token.length < 16) return false;
    const list = await readJson('inquiries');
    return list.some((item) => item.quoteToken === token && item.quote);
  }
  return false;
}

if (fsSync.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: isProduction ? '1d' : 0 }));
  app.use(async (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    if (req.method !== 'GET') return next();
    try {
      const exists = await publicRouteExists(req.path);
      res.status(exists ? 200 : 404).sendFile(path.join(distDir, 'index.html'));
    } catch (error) { next(error); }
  });
}

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues.map((issue) => issue.message).join(', ') });
  if (error instanceof multer.MulterError) return res.status(400).json({ error: error.message });
  if (error?.statusCode) return res.status(error.statusCode).json({ error: error.message });
  res.status(error?.status || 500).json({ error: error?.message || 'Unexpected server error.' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`LuckGem CMS 2.1 running on http://0.0.0.0:${port}`);
  if (jwtSecret.includes('replace-this')) console.warn('WARNING: set ADMIN_SECRET before production deployment.');
});



