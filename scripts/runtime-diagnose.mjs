import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const dataDir = path.join(root, 'server', 'data');
const envPath = path.join(root, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

const required = {
  products: ['id', 'title', 'image'],
  gems: ['id', 'name', 'image'],
  journeys: ['id', 'title', 'image'],
  stories: ['id', 'title'],
  posts: ['id', 'title'],
  pages: ['id', 'slug', 'title'],
  reviews: ['id', 'platform', 'provider'],
  certifications: ['id', 'name', 'website'],
  certificationTopics: ['id', 'slug', 'category', 'title', 'summary'],
  sources: ['id', 'name', 'baseUrl'],
};

const productOptionFields = ['metalOptions', 'gemstoneOptions', 'shapeOptions', 'caratOptions', 'settingOptions', 'bandOptions', 'ringSizeOptions'];
const gemOptionFields = ['jewelleryTypeOptions', 'metalOptions', 'settingOptions', 'ringSizeOptions'];
const currencies = new Set(['USD', 'EUR', 'GBP', 'LKR', 'AUD', 'CAD', 'CHF', 'SGD']);
let failures = 0;
let warnings = 0;

function fail(message) { failures += 1; console.error(`  âœ— ${message}`); }
function warn(message) { warnings += 1; console.warn(`  ! ${message}`); }

function validateRecords(name, data) {
  const seenIds = new Set();
  const seenSlugs = new Set();
  const seenSkus = new Set();
  const ownedMedia = new Map();

  data.forEach((record, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return fail(`${name}[${index}] is not an object`);
    for (const field of required[name] || []) if (record[field] == null || record[field] === '') fail(`${name}[${index}] (${record.id || 'no id'}) is missing ${field}`);

    if (record.id) {
      if (seenIds.has(record.id)) fail(`${name} contains duplicate id: ${record.id}`);
      seenIds.add(record.id);
    }
    if (record.slug) {
      if (seenSlugs.has(record.slug)) fail(`${name} contains duplicate slug: ${record.slug}`);
      seenSlugs.add(record.slug);
    }
    if (record.sku) {
      if (seenSkus.has(record.sku)) fail(`${name} contains duplicate SKU: ${record.sku}`);
      seenSkus.add(record.sku);
    }

    if (name === 'products' || name === 'gems') {
      const mediaUrls = [record.image, ...(Array.isArray(record.gallery) ? record.gallery : [])].filter(Boolean);
      for (const url of new Set(mediaUrls)) {
        const previous = ownedMedia.get(url);
        if (previous && previous !== record.id) fail(`${record.id}: gallery media is also assigned to ${previous}; each catalogue record must own its exact media set`);
        else ownedMedia.set(url, record.id);
      }
    }

    if (name === 'products') {
      const price = Number(record.price || 0);
      if (!Number.isFinite(price) || price < 0) fail(`${record.id}: product price must be zero or a positive number`);
      if (record.currency && !currencies.has(record.currency)) warn(`${record.id}: uncommon product currency ${record.currency}`);
      if (record.customizable !== false) for (const field of productOptionFields) if (!Array.isArray(record[field]) || record[field].length === 0) fail(`${record.id}: customizable product is missing ${field}`);
      if (!record.productStatus) fail(`${record.id}: productStatus is required`);
      if (!Array.isArray(record.gallery) || record.gallery.length === 0) fail(`${record.id}: product gallery must contain its own primary image`);
      else if (record.image && record.gallery[0] !== record.image) fail(`${record.id}: product cover image must be the first item in its owned gallery`);
    }

    if (name === 'gems') {
      const price = Number(record.price || 0);
      if (!Number.isFinite(price) || price < 0) fail(`${record.id}: gemstone price must be zero or a positive number`);
      if (record.customizable !== false) for (const field of gemOptionFields) if (!Array.isArray(record[field]) || record[field].length === 0) fail(`${record.id}: customizable gemstone is missing ${field}`);
      if (!Array.isArray(record.gallery) || record.gallery.length === 0) fail(`${record.id}: gemstone gallery must contain its own primary image`);
      else if (record.image && record.gallery[0] !== record.image) fail(`${record.id}: gemstone cover image must be the first item in its owned gallery`);
    }

    if (name === 'reviews') {
      if (!['manual', 'google', 'trustpilot'].includes(record.provider)) fail(`${record.id}: unsupported review provider ${record.provider}`);
      if (record.isDemo) {
        if (!record.quote) fail(`${record.id}: demo review needs visible sample text`);
        if (!record.published) warn(`${record.id}: demo review exists but is not public`);
      } else if (record.published && (!(Number(record.rating) > 0 || Number(record.recommendationPercent) > 0) || !record.profileUrl)) fail(`${record.id}: published review profiles need a real rating/recommendation summary and profile URL`);
    }

    if (name === 'certifications') {
      try { new URL(record.website); } catch { fail(`${record.id}: invalid certification website URL`); }
      if (record.verifyUrl) try { new URL(record.verifyUrl); } catch { fail(`${record.id}: invalid verification URL`); }
    }

    if (name === 'certificationTopics') {
      if (!Array.isArray(record.body) || record.body.length < 1) fail(`${record.id}: certification topic needs at least one body paragraph`);
      if (!Array.isArray(record.keyPoints) || record.keyPoints.length < 2) fail(`${record.id}: certification topic needs at least two key points`);
      if (record.relatedPath && !String(record.relatedPath).startsWith('/')) fail(`${record.id}: relatedPath must be an internal absolute path`);
    }

    if (name === 'sources') {
      try { new URL(record.baseUrl); } catch { fail(`${record.id}: invalid source baseUrl`); }
      if (record.authorized && record.privateResearchEnabled === false) warn(`${record.id}: authorized source is disabled for research`);
    }
  });
}

for (const name of Object.keys(required)) {
  const file = path.join(dataDir, `${name}.json`);
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(data)) throw new Error('root value is not an array');
    validateRecords(name, data);
    console.log(`âœ“ ${name}: ${data.length} records parsed`);
  } catch (error) {
    fail(`${name}: ${error.message}`);
  }
}

try {
  const settings = JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8'));
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('settings root is not an object');
  if (!settings.brandName) fail('settings.brandName is required');
  if (!settings.features || typeof settings.features !== 'object') fail('settings.features is required');
  if (!settings.email) warn('settings.email is empty; public contact email will be unavailable');
  console.log('âœ“ settings.json parsed');
} catch (error) {
  fail(`settings: ${error.message}`);
}

if (failures) {
  console.error(`\nRuntime preflight found ${failures} issue(s)${warnings ? ` and ${warnings} warning(s)` : ''}.`);
  process.exit(1);
}
console.log(`\nRuntime preflight passed${warnings ? ` with ${warnings} warning(s)` : ''}.`);
console.log(`Data directory: ${dataDir}`);
if (process.env.GROQ_API_KEY) console.log(`Aurora AI: Groq configured (${process.env.GROQ_MODEL || 'qwen/qwen3.6-27b'})`);
else console.warn('Aurora AI: GROQ_API_KEY is not configured; the safe local fallback will be used.');

