$ErrorActionPreference = "Stop"

$root = (Get-Location).Path
if (-not (Test-Path (Join-Path $root "package.json")) -or -not (Test-Path (Join-Path $root "server\index.js"))) {
  throw "Run this script from the LuckGem project root (the folder containing package.json)."
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = Join-Path $root ".aurora-backup-4.7-$stamp"
New-Item -ItemType Directory -Force -Path $backup | Out-Null

$backupFiles = @(
  "server\index.js",
  "server\aurora-engine.js",
  "src\components\AuroraAI.tsx",
  "src\components\JewelleryFinder.tsx",
  "src\components\QuickInquiry.tsx",
  "src\components\Header.tsx"
)
foreach ($relative in $backupFiles) {
  $source = Join-Path $root $relative
  if (Test-Path $source) {
    $destination = Join-Path $backup $relative
    New-Item -ItemType Directory -Force -Path (Split-Path $destination -Parent) | Out-Null
    Copy-Item $source $destination -Force
  }
}

Write-Host "LuckGem Aurora 4.7 upgrade" -ForegroundColor Cyan
Write-Host "Backup: $backup" -ForegroundColor DarkGray

# Write server/aurora-engine.js
$target = Join-Path $root 'server\aurora-engine.js'
New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
@'
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

const requestSchema = z.object({
  message: z.string().trim().min(2).max(1200),
  context: z.object({
    path: z.string().max(400).default('/'),
    search: z.string().max(800).default(''),
    title: z.string().max(300).optional().default(''),
    visibleText: z.string().max(9000).optional().default(''),
  }).optional().default({ path: '/', search: '', title: '', visibleText: '' }),
  history: z.array(z.object({ role: z.enum(['user', 'aurora']), text: z.string().max(1600) })).max(16).optional().default([]),
  memory: z.object({
    occasion: z.string().max(100).optional().default(''),
    recipient: z.string().max(100).optional().default(''),
    jewelleryType: z.string().max(100).optional().default(''),
    gemstone: z.string().max(100).optional().default(''),
    colour: z.string().max(100).optional().default(''),
    style: z.string().max(100).optional().default(''),
    metal: z.string().max(100).optional().default(''),
    shape: z.string().max(100).optional().default(''),
    origin: z.string().max(100).optional().default(''),
    treatment: z.string().max(100).optional().default(''),
    budget: z.string().max(100).optional().default(''),
    timeline: z.string().max(100).optional().default(''),
    ringSize: z.string().max(100).optional().default(''),
    notes: z.string().max(500).optional().default(''),
  }).optional().default({}),
});

const memorySchema = z.object({
  occasion: z.string().max(100).default(''),
  recipient: z.string().max(100).default(''),
  jewelleryType: z.string().max(100).default(''),
  gemstone: z.string().max(100).default(''),
  colour: z.string().max(100).default(''),
  style: z.string().max(100).default(''),
  metal: z.string().max(100).default(''),
  shape: z.string().max(100).default(''),
  origin: z.string().max(100).default(''),
  treatment: z.string().max(100).default(''),
  budget: z.string().max(100).default(''),
  timeline: z.string().max(100).default(''),
  ringSize: z.string().max(100).default(''),
  notes: z.string().max(500).default(''),
});

const outputSchema = z.object({
  answer: z.string().trim().min(1).max(2400),
  result_ids: z.array(z.string().trim().max(180)).max(6).default([]),
  action_intents: z.array(z.enum(['finder', 'inquiry', 'browse_jewellery', 'browse_gemstones', 'learn', 'customize_current'])).max(3).default([]),
  suggestions: z.array(z.string().trim().min(1).max(140)).max(4).default([]),
  memory: memorySchema.default({}),
});

const groqModel = () => String(process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim();
const groqConfigured = () => Boolean(String(process.env.GROQ_API_KEY || '').trim());
const timeoutMs = () => Math.max(3000, Number(process.env.GROQ_TIMEOUT_MS || 15000));

function clean(value = '') {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function words(value = '') {
  const stop = new Set(['the','and','for','with','that','this','what','which','from','your','about','have','does','can','you','are','our','how','find','show','tell','want','need','would','like','please','give','some','into','there','their','them','then','than','also','just','looking']);
  return clean(value).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((word) => word.length > 2 && !stop.has(word));
}

function scoreText(query, text) {
  const haystack = ` ${clean(text).toLowerCase()} `;
  const queryWords = words(query);
  return queryWords.reduce((score, word) => score + (haystack.includes(` ${word} `) ? 8 : haystack.includes(word) ? 3 : 0), 0);
}

function numberOrZero(value) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n : 0;
}

function compactObject(object) {
  return Object.fromEntries(Object.entries(object || {}).filter(([, value]) => value !== '' && value != null && !(Array.isArray(value) && value.length === 0)));
}

function productRecord(item) {
  const price = numberOrZero(item.price);
  const url = `/designs/${encodeURIComponent(item.slug || item.id)}`;
  const facts = compactObject({
    category: item.category,
    label: item.label,
    sku: item.sku,
    price: price || null,
    currency: item.currency || 'USD',
    status: item.productStatus,
    quantity: item.quantity,
    customizable: item.customizable,
    gemstone: item.gemstone,
    species: item.species,
    carat: item.carat,
    origin: item.origin,
    treatment: item.treatment,
    shape: item.shape,
    cut: item.cut,
    colour: item.colour,
    clarity: item.clarity,
    certificate: item.certificate,
    dimensions: item.dimensions,
    metal: item.metal,
    metalPurity: item.metalPurity,
    setting: item.setting,
    accentStones: item.accentStones,
    band: item.band,
    ringSize: item.ringSize,
    production: item.production,
    warranty: item.warranty,
    customOptions: item.customOptions,
    metalOptions: item.metalOptions,
    gemstoneOptions: item.gemstoneOptions,
    shapeOptions: item.shapeOptions,
    caratOptions: item.caratOptions,
    settingOptions: item.settingOptions,
    bandOptions: item.bandOptions,
    ringSizeOptions: item.ringSizeOptions,
    engravingAvailable: item.engravingAvailable,
    description: item.description,
    longDescription: item.longDescription,
  });
  return {
    recordId: `product:${item.id}`,
    type: 'Jewellery',
    id: item.id,
    title: item.title,
    url,
    image: item.image,
    meta: [item.category, item.gemstone, item.shape, price ? `${item.currency || 'USD'} ${price.toLocaleString()}` : item.productStatus].filter(Boolean).join(' · '),
    price,
    currency: item.currency || 'USD',
    category: item.category || '',
    searchText: clean([item.title, item.category, item.label, item.gemstone, item.species, item.carat, item.origin, item.treatment, item.shape, item.cut, item.colour, item.clarity, item.metal, item.setting, item.band, item.description, item.longDescription, ...(item.customOptions || [])].filter(Boolean).join(' ')),
    facts,
  };
}

function gemRecord(item) {
  const price = numberOrZero(item.price);
  const url = `/gemstones/${encodeURIComponent(item.slug || item.id)}`;
  const facts = compactObject({
    sku: item.sku,
    price: price || null,
    currency: item.currency || 'USD',
    status: item.productStatus || item.availability,
    customizable: item.customizable,
    species: item.species,
    variety: item.variety,
    carat: item.carat,
    caratRange: item.caratRange,
    shape: item.shape,
    cut: item.cut,
    colour: item.colour,
    tone: item.tone,
    saturation: item.saturation,
    origin: item.origin,
    treatment: item.treatment,
    dimensions: item.dimensions,
    clarity: item.clarity,
    phenomenon: item.phenomenon,
    certificate: item.certificate,
    availability: item.availability,
    description: item.description,
    buyingNotes: item.buyingNotes,
    jewelleryTypeOptions: item.jewelleryTypeOptions,
    metalOptions: item.metalOptions,
    settingOptions: item.settingOptions,
    ringSizeOptions: item.ringSizeOptions,
  });
  return {
    recordId: `gem:${item.id}`,
    type: 'Gemstone',
    id: item.id,
    title: item.name,
    url,
    image: item.image,
    meta: [item.variety || item.species, item.carat ? `${item.carat} ct` : item.caratRange, item.shape, item.origin].filter(Boolean).join(' · '),
    price,
    currency: item.currency || 'USD',
    category: item.variety || item.species || '',
    searchText: clean([item.name, item.species, item.variety, item.carat, item.caratRange, item.shape, item.cut, item.colour, item.tone, item.saturation, item.origin, item.treatment, item.clarity, item.certificate, item.availability, item.description, ...(item.buyingNotes || []), ...(item.jewelleryTypeOptions || [])].filter(Boolean).join(' ')),
    facts,
  };
}

function contentRecord(item, type, urlPrefix, titleKey = 'title') {
  const title = item[titleKey] || item.title || item.name || item.id;
  const slug = item.slug || item.id;
  const body = [item.hero, item.excerpt, item.summary, item.body, item.highlights, item.included, item.excluded, item.notes, item.steps]
    .flat(3).filter(Boolean).join(' ');
  return {
    recordId: `${type.toLowerCase().replace(/\s+/g, '-')}:${item.id}`,
    type,
    id: item.id,
    title,
    url: urlPrefix ? `${urlPrefix}/${encodeURIComponent(slug)}` : `/${encodeURIComponent(slug)}`,
    image: item.image,
    meta: [item.category, item.readTime, item.duration, item.tag].filter(Boolean).join(' · '),
    price: type === 'Journey' ? numberOrZero(item.usd) : 0,
    currency: type === 'Journey' ? 'USD' : '',
    category: item.category || item.tag || '',
    searchText: clean([title, item.category, item.excerpt, item.hero, item.summary, body].filter(Boolean).join(' ')),
    facts: compactObject({
      title,
      hero: item.hero,
      excerpt: item.excerpt,
      category: item.category,
      readTime: item.readTime,
      body: item.body,
      duration: item.duration,
      pickup: item.pickup,
      group: item.group,
      usd: item.usd,
      lkr: item.lkr,
      tag: item.tag,
      summary: item.summary,
      highlights: item.highlights,
      included: item.included,
      excluded: item.excluded,
      notes: item.notes,
      steps: item.steps,
    }),
  };
}

function buildSiteFacts(settings) {
  return [
    {
      recordId: 'site:identity', type: 'Site guide', title: 'About LuckGem', url: '/about', image: '', meta: 'Brand and studio',
      searchText: clean(`${settings.brandName || 'LuckGem Boutique'} ${settings.tagline || ''} Sri Lanka natural gemstones bespoke jewellery private gem journeys consultation-led studio ${settings.address || ''}`),
      facts: {
        brand: settings.brandName || 'LuckGem Boutique',
        tagline: settings.tagline || '',
        address: settings.address || 'Sri Lanka',
        email: settings.email || '',
        announcement: settings.announcement || '',
      },
    },
    {
      recordId: 'site:customization', type: 'Site guide', title: 'Customization and quotations', url: '/create', image: '', meta: 'How custom work works',
      searchText: 'customization customise customize bespoke custom quote quotation fixed price product specification change stone gemstone carat metal setting band ring size engraving CAD approval production studio',
      facts: {
        rule: 'A published product specification can have a fixed price. If the shopper changes the gemstone, stone size or carat direction, metal, setting, band, ring size, engraving or another specification, the studio confirms a separate custom quotation.',
        workflow: ['Choose a product reference or gemstone', 'Define the requested changes', 'Send the exact configuration to the private studio', 'Studio confirms the stone and line-item quotation', 'CAD/proportions are approved where needed', 'Craft, setting and quality control', 'Collection or insured delivery'],
        admin: 'The exact customer configuration is stored with the enquiry in the Admin inbox before email delivery is attempted.',
      },
    },
    {
      recordId: 'site:gem-education', type: 'Site guide', title: 'The 4Cs + 3', url: '/learn#four-cs-plus-three', image: '', meta: 'Gemstone education',
      searchText: '4Cs colour clarity cut carat treatment origin certification gemstone education sapphire heat heated unheated laboratory report',
      facts: {
        framework: ['Colour', 'Clarity', 'Cut', 'Carat', 'Treatment', 'Origin', 'Certification'],
        principle: 'For coloured gemstones, the traditional four Cs are a useful starting point, while treatment, origin and certification should remain equally visible.',
        origin: 'LuckGem treats origin as documented information and does not infer geographic origin from appearance.',
        treatment: 'Treatment wording should remain attached to the gemstone record and be confirmed with the final stone and laboratory report where relevant.',
      },
    },
    {
      recordId: 'site:pricing', type: 'Site guide', title: 'Pricing', url: '/create', image: '', meta: 'Fixed specification versus custom quote',
      searchText: 'pricing price cost budget fixed price custom quote quotation estimate deposit',
      facts: {
        fixedPrice: 'A displayed fixed price applies to the published product specification only.',
        customPrice: 'Customized specifications are not promised at the original price. The studio confirms a private quotation after reviewing the requested configuration and stone.',
        zeroPrice: 'A catalogue record with price 0 should be treated as Price on request rather than as a free item.',
      },
    },
    {
      recordId: 'site:inquiries', type: 'Site guide', title: 'Private enquiries', url: '/contact', image: '', meta: 'Studio handoff',
      searchText: 'contact inquiry enquiry consultation studio email whatsapp quote proposal private appointment',
      facts: {
        email: settings.inquiryEmail || settings.email || '',
        whatsapp: settings.whatsappNumber || '',
        storage: 'Website enquiries are stored in the private Admin inbox before email delivery is attempted.',
        quote: 'The studio can assemble stone, metal, CAD, accents, certification and delivery into a line-item quotation and send a private proposal.',
      },
    },
    {
      recordId: 'site:faq', type: 'Site guide', title: 'Frequently asked questions', url: '/', image: '', meta: 'Useful answers before starting',
      searchText: 'faq every jewellery piece customised source stone own gemstone quote after request delivery aftercare proposal custom size',
      facts: {
        questions: [
          ['Can every jewellery piece be customised?', 'Each product has its own Admin-controlled customization set. Typical choices include gemstone, shape, carat direction, metal, setting, band, ring size and engraving.'],
          ['Can I start with my own gemstone or idea?', 'Yes. A customer can start from a LuckGem jewellery reference, a gemstone sourcing profile, an existing stone, a screenshot or an incomplete idea and let the studio structure the rest.'],
          ['What happens after I request a quote?', 'The exact configuration is stored in Admin and emailed to the studio. The team can confirm the stone, assemble line-item pricing, send a private proposal and continue through approval, CAD, production and delivery.'],
        ],
      },
    },
    {
      recordId: 'site:reviews', type: 'Site guide', title: 'Reviews', url: '/', image: '', meta: 'Google, Trustpilot and regional sources',
      searchText: 'reviews google trustpilot verified sample demo ratings customer feedback',
      facts: {
        integrations: 'The review layer is designed to support Google, Trustpilot and regional review sources.',
        samples: 'Any review explicitly marked Sample review or Not verified is demonstration content and must not be represented as verified customer feedback.',
      },
    },
  ];
}

async function readJson(dataDir, name, fallback) {
  try {
    const raw = await fs.readFile(path.join(dataDir, `${name}.json`), 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function buildKnowledge(dataDir) {
  const [products, gems, posts, pages, journeys, stories, reviews, settings] = await Promise.all([
    readJson(dataDir, 'products', []),
    readJson(dataDir, 'gems', []),
    readJson(dataDir, 'posts', []),
    readJson(dataDir, 'pages', []),
    readJson(dataDir, 'journeys', []),
    readJson(dataDir, 'stories', []),
    readJson(dataDir, 'reviews', []),
    readJson(dataDir, 'settings', {}),
  ]);

  const records = [
    ...products.filter((x) => x.published).map(productRecord),
    ...gems.filter((x) => x.published).map(gemRecord),
    ...posts.filter((x) => x.published).map((x) => contentRecord(x, 'Guide', '/journal')),
    ...pages.filter((x) => x.published).map((x) => contentRecord(x, 'Page', '')),
    ...journeys.filter((x) => x.published).map((x) => contentRecord(x, 'Journey', '/journeys')),
    ...stories.filter((x) => x.published).map((x) => contentRecord(x, 'Story', '')),
    ...buildSiteFacts(settings),
  ];

  const publishedReviewFacts = reviews.filter((x) => x.published).map((review) => ({
    recordId: `review:${review.id}`,
    type: 'Review source',
    id: review.id,
    title: review.label || review.platform || review.provider,
    url: review.profileUrl || '/',
    image: '',
    meta: [review.platform, review.region, review.rating ? `${review.rating}/5` : '', review.reviewCount ? `${review.reviewCount} reviews` : '', review.sample ? 'Sample review' : ''].filter(Boolean).join(' · '),
    category: 'reviews', price: 0, currency: '',
    searchText: clean([review.platform, review.provider, review.region, review.label, review.badgeText, review.quote, review.author, review.sample ? 'sample demo not verified' : 'verified'].filter(Boolean).join(' ')),
    facts: compactObject({
      platform: review.platform,
      provider: review.provider,
      region: review.region,
      rating: review.rating,
      reviewCount: review.reviewCount,
      label: review.label,
      badgeText: review.badgeText,
      quote: review.quote,
      author: review.author,
      sample: review.sample,
      verified: review.verified,
      profileUrl: review.profileUrl,
    }),
  }));
  records.push(...publishedReviewFacts);

  return { records, settings };
}

function typeMatches(record, types = []) {
  if (!Array.isArray(types) || !types.length) return true;
  const normalized = types.map((x) => String(x).toLowerCase());
  const type = record.type.toLowerCase();
  if (normalized.includes('all')) return true;
  if (normalized.includes('jewellery') && type === 'jewellery') return true;
  if (normalized.includes('gemstone') && type === 'gemstone') return true;
  if (normalized.includes('guide') && ['guide', 'site guide', 'page'].includes(type)) return true;
  if (normalized.includes('journey') && type === 'journey') return true;
  if (normalized.includes('review') && type === 'review source') return true;
  return normalized.some((wanted) => type.includes(wanted));
}

function filterContains(record, key, value) {
  if (!value) return true;
  const needle = clean(value).toLowerCase();
  if (!needle) return true;
  const facts = record.facts || {};
  const targeted = clean([facts[key], record.category, record.searchText].flat(2).join(' ')).toLowerCase();
  return targeted.includes(needle);
}

function searchKnowledge(records, args = {}) {
  const query = clean(args.query || '');
  const maxPrice = numberOrZero(args.max_price);
  const minPrice = numberOrZero(args.min_price);
  const limit = Math.max(1, Math.min(10, Number(args.limit || 6)));

  const filtered = records.filter((record) => {
    if (!typeMatches(record, args.types)) return false;
    if (maxPrice && record.price && record.price > maxPrice) return false;
    if (minPrice && record.price && record.price < minPrice) return false;
    if (!filterContains(record, 'gemstone', args.gemstone)) return false;
    if (!filterContains(record, 'colour', args.colour)) return false;
    if (!filterContains(record, 'metal', args.metal)) return false;
    if (!filterContains(record, 'shape', args.shape)) return false;
    if (!filterContains(record, 'origin', args.origin)) return false;
    if (!filterContains(record, 'treatment', args.treatment)) return false;
    if (args.jewellery_type && !record.searchText.toLowerCase().includes(clean(args.jewellery_type).toLowerCase())) return false;
    if (args.occasion) {
      const occasion = clean(args.occasion).toLowerCase();
      const t = record.searchText.toLowerCase();
      const engagementBridge = /proposal|engagement/.test(occasion) && /ring|engagement/.test(t);
      const weddingBridge = /wedding|marriage/.test(occasion) && /wedding|band|ring/.test(t);
      const giftBridge = /gift|anniversary|birthday/.test(occasion) && /ring|pendant|earring|bracelet|jewellery/.test(t);
      if (!t.includes(occasion) && !engagementBridge && !weddingBridge && !giftBridge) return false;
    }
    return true;
  });

  return filtered.map((record) => {
    let score = query ? scoreText(query, `${record.title} ${record.searchText}`) : 1;
    if (args.jewellery_type && record.searchText.toLowerCase().includes(clean(args.jewellery_type).toLowerCase())) score += 12;
    if (args.gemstone && record.searchText.toLowerCase().includes(clean(args.gemstone).toLowerCase())) score += 12;
    if (args.colour && record.searchText.toLowerCase().includes(clean(args.colour).toLowerCase())) score += 8;
    if (args.occasion) {
      const occasion = clean(args.occasion).toLowerCase();
      if (record.searchText.toLowerCase().includes(occasion)) score += 10;
      if (/proposal|engagement/.test(occasion) && /engagement ring/.test(record.searchText.toLowerCase())) score += 14;
    }
    if (maxPrice && record.price && record.price <= maxPrice) score += 6;
    return { record, score };
  }).filter(({ score }) => !query || score > 0)
    .sort((a, b) => b.score - a.score || a.record.title.localeCompare(b.record.title))
    .slice(0, limit)
    .map(({ record }) => record);
}

function publicRecord(record, detailed = false) {
  return compactObject({
    record_id: record.recordId,
    type: record.type,
    title: record.title,
    url: record.url,
    meta: record.meta,
    price: record.price || null,
    currency: record.currency || '',
    facts: detailed ? record.facts : undefined,
  });
}

function currentPageRecord(records, context = {}) {
  const pathname = clean(context.path || '/').split('?')[0];
  if (!pathname || pathname === '/') {
    return {
      record_id: 'site:home',
      type: 'Current page',
      title: context.title || 'LuckGem home',
      url: '/',
      facts: { visibleText: clean(context.visibleText || '').slice(0, 6000) },
    };
  }
  const exact = records.find((record) => record.url.split('#')[0] === pathname);
  if (exact) return publicRecord(exact, true);
  return {
    record_id: `page:${pathname}`,
    type: 'Current page',
    title: context.title || pathname,
    url: pathname,
    facts: { visibleText: clean(context.visibleText || '').slice(0, 6000) },
  };
}

function actionFromIntent(intent, contextPath = '/') {
  if (intent === 'finder') return { label: 'Open Jewellery Finder', type: 'finder' };
  if (intent === 'inquiry') return { label: 'Start a private enquiry', type: 'inquiry' };
  if (intent === 'browse_jewellery') return { label: 'Browse jewellery', type: 'link', url: '/designs' };
  if (intent === 'browse_gemstones') return { label: 'Browse gemstones', type: 'link', url: '/gemstones' };
  if (intent === 'learn') return { label: 'Explore gemstone guidance', type: 'link', url: '/learn' };
  if (intent === 'customize_current' && String(contextPath).startsWith('/designs/')) return { label: 'Customize this piece', type: 'link', url: `${contextPath}#customize` };
  return null;
}

const tools = [
  {
    type: 'function',
    function: {
      name: 'search_luckgem',
      description: 'Search LuckGem published jewellery, gemstones, guides, journeys, pages and review sources. Use this whenever the shopper asks what LuckGem has, wants recommendations, or asks a site-specific question that may be answered by published records.',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: {
          query: { type: 'string', description: 'Natural language search terms capturing the shopper intent.' },
          types: { type: 'array', items: { type: 'string', enum: ['all', 'jewellery', 'gemstone', 'guide', 'journey', 'review'] } },
          jewellery_type: { type: 'string', description: 'Ring, engagement ring, pendant, necklace, earrings, bracelet, wedding band, etc.' },
          occasion: { type: 'string', description: 'Engagement, proposal, wedding, anniversary, gift, heirloom, etc.' },
          gemstone: { type: 'string' },
          colour: { type: 'string' },
          metal: { type: 'string' },
          shape: { type: 'string' },
          origin: { type: 'string' },
          treatment: { type: 'string' },
          max_price: { type: 'number' },
          min_price: { type: 'number' },
          limit: { type: 'integer', minimum: 1, maximum: 10 },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_luckgem_record',
      description: 'Open one LuckGem record returned by search_luckgem to inspect its exact specifications or content before answering.',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: { record_id: { type: 'string' } },
        required: ['record_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_current_page',
      description: 'Read the LuckGem page the shopper is currently viewing, including its published record or visible page text.',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_site_facts',
      description: 'Search LuckGem operational and educational facts such as customization, pricing, enquiries, 4Cs + 3, reviews and studio process.',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: { topic: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 6 } },
        required: ['topic'],
      },
    },
  },
];

async function groqRequest(body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs());
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${String(process.env.GROQ_API_KEY || '').trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload?.error?.message || `Groq request failed with HTTP ${response.status}`);
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

function systemPrompt() {
  return `You are Aurora, the personal shopping and gemstone companion for LuckGem, a Sri Lankan gemstone and bespoke jewellery studio.

You are not a generic chatbot and you are not a canned recommendation engine. You have local tools that read LuckGem's current published site data. USE THEM.

BEHAVIOUR:
- For any question about products, gemstones, prices, availability, customization options, site pages, journeys, reviews, policies/process, or "what do you have", call a LuckGem tool before answering.
- For recommendations, translate the shopper's language into useful filters. Example: "ring to propose to my girlfriend" means proposal/engagement + ring, but do not assume sapphire, colour, metal or budget unless they said it.
- If several real LuckGem records fit, show useful variety rather than repeatedly forcing the same featured item.
- If a shopper asks "what necklaces do you have", search jewellery specifically for necklace/pendant and report all relevant published matches up to a useful limit.
- Use conversation history and SHOPPER_MEMORY. Carry forward explicit preferences until the shopper changes them. Do not overwrite known preferences with guesses.
- Ask one concise follow-up when a missing preference materially changes the recommendation (for example budget, stone preference or metal), while still showing relevant starting points if available.
- If the current page is relevant, use get_current_page before discussing its specifications.
- Never invent catalogue entries, URLs, prices, origin, treatment, certificates, stock, delivery claims, ratings or policies.
- A product price of 0 means Price on request, not free.
- A displayed fixed price applies only to the published specification. Changed specifications require a studio-confirmed quote.
- Treat origin and treatment as documented record fields, never infer them from appearance.
- Any review marked sample/demo/not verified is not a genuine verified review.
- If LuckGem does not publish the requested information, say so and offer the studio enquiry.
- Keep answers warm, precise and useful. Do not say "I am an AI" unless asked. Avoid repetitive phrases like "Consider the...".

At the final response stage you will be asked for JSON. The visible answer should normally be 2-5 short sentences, personalized to the shopper's request.`;
}

async function runTool(name, args, knowledge, context) {
  const { records } = knowledge;
  if (name === 'search_luckgem') {
    const results = searchKnowledge(records, args);
    return { count: results.length, results: results.map((record) => publicRecord(record, true)) };
  }
  if (name === 'get_luckgem_record') {
    const record = records.find((item) => item.recordId === args.record_id);
    return record ? publicRecord(record, true) : { error: 'Record not found.' };
  }
  if (name === 'get_current_page') return currentPageRecord(records, context);
  if (name === 'get_site_facts') {
    const facts = records.filter((record) => record.recordId.startsWith('site:'));
    const results = searchKnowledge(facts, { query: args.topic, types: ['guide'], limit: args.limit || 4 });
    return { count: results.length, results: results.map((record) => publicRecord(record, true)) };
  }
  return { error: 'Unknown tool.' };
}

async function groqAgent({ message, context, history, memory, knowledge }) {
  const currentPage = currentPageRecord(knowledge.records, context);
  const messages = [
    { role: 'system', content: systemPrompt() },
    {
      role: 'system',
      content: `SHOPPER_MEMORY (explicit preferences retained from previous turns): ${JSON.stringify(memory || {})}\nCURRENT_PAGE_HINT: ${JSON.stringify({ title: context.title || '', path: context.path || '/', record: currentPage })}`,
    },
    ...history.slice(-12).map((item) => ({ role: item.role === 'aurora' ? 'assistant' : 'user', content: item.text })),
    { role: 'user', content: message },
  ];

  const seenRecordIds = new Set();
  for (let round = 0; round < 3; round += 1) {
    const payload = await groqRequest({
      model: groqModel(),
      messages,
      tools,
      tool_choice: 'auto',
      temperature: 0.15,
      top_p: 0.9,
      max_completion_tokens: 650,
    });
    const assistant = payload?.choices?.[0]?.message;
    if (!assistant) throw new Error('Groq returned no Aurora message.');
    messages.push(assistant);
    const calls = Array.isArray(assistant.tool_calls) ? assistant.tool_calls : [];
    if (!calls.length) break;
    for (const call of calls) {
      let args = {};
      try { args = JSON.parse(call.function?.arguments || '{}'); } catch { args = {}; }
      const result = await runTool(call.function?.name, args, knowledge, context);
      const scan = (value) => {
        if (!value || typeof value !== 'object') return;
        if (value.record_id) seenRecordIds.add(value.record_id);
        if (Array.isArray(value)) value.forEach(scan);
        else Object.values(value).forEach(scan);
      };
      scan(result);
      messages.push({ role: 'tool', tool_call_id: call.id, name: call.function?.name, content: JSON.stringify(result) });
    }
  }

  messages.push({
    role: 'system',
    content: `Now produce the shopper-facing response. Return ONLY valid JSON with exactly this shape:
{"answer":"...","result_ids":["product:id"],"action_intents":["finder"],"suggestions":["..."],"memory":{"occasion":"","recipient":"","jewelleryType":"","gemstone":"","colour":"","style":"","metal":"","shape":"","origin":"","treatment":"","budget":"","timeline":"","ringSize":"","notes":""}}

RESULT RULES:
- result_ids may only use record_id values that appeared in tool results or the current page context.
- Use at most 6 results, 3 actions and 4 suggestions.
- Allowed actions: finder, inquiry, browse_jewellery, browse_gemstones, learn, customize_current.
- Update memory only with preferences the shopper explicitly stated or clearly confirmed in conversation. Preserve existing memory values when still applicable; do not guess missing preferences.
- If the shopper asked a direct informational question, answer it directly before suggesting products.
- Do not repeat the same recommendation unless it is genuinely the best match for the new request.`,
  });

  const finalPayload = await groqRequest({
    model: groqModel(),
    messages,
    temperature: 0.2,
    top_p: 0.9,
    max_completion_tokens: 900,
    response_format: { type: 'json_object' },
  });
  const content = finalPayload?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Groq returned an empty Aurora response.');
  const parsed = outputSchema.parse(JSON.parse(content));
  const allowed = new Set([...seenRecordIds, currentPage.record_id].filter(Boolean));
  parsed.result_ids = parsed.result_ids.filter((id) => allowed.has(id));
  return { ...parsed, model: finalPayload?.model || groqModel() };
}

function localFallback(message, knowledge, memory) {
  const matches = searchKnowledge(knowledge.records, { query: message, types: ['jewellery', 'gemstone', 'guide'], limit: 5 });
  return {
    answer: matches.length
      ? `I found ${matches.length} published LuckGem ${matches.length === 1 ? 'record' : 'records'} related to that request. Groq is temporarily unavailable, so I am showing catalogue matches without adding any unverified claims.`
      : 'I could not find a confident published LuckGem match from that wording. Try adding the jewellery type, occasion, gemstone, colour or budget, or send the studio a private enquiry.',
    result_ids: matches.map((item) => item.recordId),
    action_intents: matches.some((item) => item.type === 'Jewellery') ? ['finder'] : ['inquiry'],
    suggestions: ['Tell me the occasion', 'Add a budget', 'Choose a gemstone', 'Ask the studio'],
    memory: memorySchema.parse(memory || {}),
    provider: 'local-fallback',
    model: null,
  };
}

export function createAuroraHandlers({ dataDir }) {
  return {
    status(_req, res) {
      res.json({
        provider: groqConfigured() ? 'groq-tools' : 'local-fallback',
        configured: groqConfigured(),
        model: groqConfigured() ? groqModel() : null,
        capabilities: ['catalogue-search', 'record-reading', 'current-page-context', 'site-facts', 'conversation-memory'],
      });
    },

    async chat(req, res, next) {
      try {
        const parsed = requestSchema.parse(req.body || {});
        const knowledge = await buildKnowledge(dataDir);
        if (knowledge.settings?.features?.aurora === false) return res.status(404).json({ error: 'Aurora AI is disabled.' });
        const fallback = localFallback(parsed.message, knowledge, parsed.memory);
        if (!groqConfigured()) {
          const recordMap = new Map(knowledge.records.map((record) => [record.recordId, record]));
          return res.json({
            ...fallback,
            matches: fallback.result_ids.map((id) => recordMap.get(id)).filter(Boolean).map((record) => {
              const { searchText, facts, price, currency, category, recordId, ...publicItem } = record;
              return publicItem;
            }),
            actions: fallback.action_intents.map((intent) => actionFromIntent(intent, parsed.context.path)).filter(Boolean),
          });
        }

        try {
          const groq = await groqAgent({ ...parsed, knowledge });
          const recordMap = new Map(knowledge.records.map((record) => [record.recordId, record]));
          const matches = groq.result_ids.map((id) => recordMap.get(id)).filter(Boolean).map((record) => ({
            type: record.type,
            id: record.id || record.recordId,
            title: record.title,
            url: record.url,
            image: record.image,
            meta: record.meta,
          }));
          const actions = groq.action_intents.map((intent) => actionFromIntent(intent, parsed.context.path)).filter(Boolean);
          return res.json({
            answer: groq.answer,
            matches,
            actions,
            suggestions: groq.suggestions,
            memory: groq.memory,
            provider: 'groq-tools',
            model: groq.model,
          });
        } catch (error) {
          console.error('[Aurora/Groq tools]', error?.message || error);
          const recordMap = new Map(knowledge.records.map((record) => [record.recordId, record]));
          return res.json({
            ...fallback,
            matches: fallback.result_ids.map((id) => recordMap.get(id)).filter(Boolean).map((record) => ({
              type: record.type,
              id: record.id || record.recordId,
              title: record.title,
              url: record.url,
              image: record.image,
              meta: record.meta,
            })),
            actions: fallback.action_intents.map((intent) => actionFromIntent(intent, parsed.context.path)).filter(Boolean),
            fallbackReason: 'groq-tools-unavailable',
          });
        }
      } catch (error) {
        next(error);
      }
    },
  };
}

'@ | Set-Content $target -Encoding UTF8

# Write src/components/AuroraAI.tsx
$target = Join-Path $root 'src\components\AuroraAI.tsx'
New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
@'
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bot, Gem, MessageCircle, Search, Sparkles, WandSparkles, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { useContent } from '../App';
import SmartImage from './SmartImage';

type Match = { type: string; id: string; title: string; url: string; image?: string; meta?: string };
type AuroraAction = { label: string; type: 'link' | 'finder' | 'inquiry'; url?: string };
type Message = { role: 'user' | 'aurora'; text: string; matches?: Match[]; actions?: AuroraAction[]; suggestions?: string[] };
type AuroraStatus = { provider: 'groq' | 'groq-tools' | 'local-fallback'; configured: boolean; model: string | null };
export type AuroraMemory = { occasion?: string; recipient?: string; jewelleryType?: string; gemstone?: string; colour?: string; style?: string; metal?: string; shape?: string; origin?: string; treatment?: string; budget?: string; timeline?: string; ringSize?: string; notes?: string };

type Props = { open: boolean; onClose: () => void };

const STORAGE_KEY = 'luckgem_aurora_conversation_v2';
const MEMORY_KEY = 'luckgem_aurora_memory_v1';

export default function AuroraAI({ open, onClose }: Props) {
  const { settings } = useContent();
  const location = useLocation();
  const defaultWelcome = settings.auroraWelcome || 'Tell me what you are shopping for. I can narrow the catalogue, explain stones and help you prepare a custom enquiry.';
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved) && saved.length) return saved.slice(-18);
    } catch { /* ignore */ }
    return [{ role: 'aurora', text: defaultWelcome, suggestions: ['Find an engagement ring', 'Help me choose a sapphire', 'I have a budget', 'How does customization work?'] }];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<AuroraStatus | null>(null);
  const [memory, setMemory] = useState<AuroraMemory>(() => {
    try { return JSON.parse(localStorage.getItem(MEMORY_KEY) || '{}') || {}; } catch { return {}; }
  });
  const end = useRef<HTMLDivElement | null>(null);

  const contextLabel = useMemo(() => {
    if (location.pathname.startsWith('/designs/')) return 'Viewing a jewellery piece';
    if (location.pathname.startsWith('/designs')) return 'Browsing jewellery';
    if (location.pathname.startsWith('/gemstones/')) return 'Viewing a gemstone';
    if (location.pathname.startsWith('/gemstones')) return 'Browsing gemstones';
    if (location.pathname.startsWith('/learn')) return 'Reading gemstone guidance';
    return 'LuckGem companion';
  }, [location.pathname]);

  const hasConversation = messages.some((message) => message.role === 'user');

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-18))); localStorage.setItem(MEMORY_KEY, JSON.stringify(memory)); } catch { /* ignore */ }
    if (open) setTimeout(() => end.current?.scrollIntoView({ block: 'end' }), 20);
  }, [open, messages, memory]);


  useEffect(() => {
    if (!open || status) return;
    api<AuroraStatus>('/api/aurora/status').then(setStatus).catch(() => setStatus({ provider: 'local-fallback', configured: false, model: null }));
  }, [open, status]);

  async function send(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const message = (suggested || input).trim();
    if (!message || loading) return;
    const nextMessages = [...messages, { role: 'user' as const, text: message }].slice(-12);
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    try {
      const visibleText = typeof document !== 'undefined'
        ? (document.querySelector('main')?.textContent || document.body?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 8500)
        : '';
      const result = await api<{ answer: string; matches?: Match[]; actions?: AuroraAction[]; suggestions?: string[]; memory?: AuroraMemory }>('/api/aurora', {
        method: 'POST',
        body: JSON.stringify({
          message,
          context: { path: location.pathname, search: location.search, title: typeof document !== 'undefined' ? document.title : '', visibleText },
          history: nextMessages.slice(-12).map(({ role, text }) => ({ role, text })),
          memory,
        }),
      });
      if (result.memory) setMemory(result.memory);
      setMessages((current) => [...current, { role: 'aurora' as const, text: result.answer, matches: result.matches || [], actions: result.actions || [], suggestions: result.suggestions || [] }].slice(-18));
    } catch {
      setMessages((current) => [...current, {
        role: 'aurora' as const,
        text: 'I could not reach LuckGem’s catalogue service just now. You can still use the Jewellery Finder or send the studio a private enquiry.',
        actions: [{ label: 'Open Jewellery Finder', type: 'finder' }, { label: 'Enquire', type: 'inquiry' }] as AuroraAction[],
      }].slice(-18));
    } finally { setLoading(false); }
  }

  function handleAction(action: AuroraAction) {
    if (action.type === 'finder') window.dispatchEvent(new CustomEvent('luckgem:open-finder', { detail: { memory } }));
    if (action.type === 'inquiry') window.dispatchEvent(new CustomEvent('luckgem:open-inquiry', { detail: { memory } }));
    onClose();
  }

  function reset() {
    const fresh: Message[] = [{ role: 'aurora', text: defaultWelcome, suggestions: ['Find an engagement ring', 'Help me choose a sapphire', 'I have a budget', 'How does customization work?'] }];
    setMessages(fresh);
    setMemory({});
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(MEMORY_KEY); } catch { /* ignore */ }
  }

  if (!open) return null;
  return <div className="ref-tool-overlay ref-aurora-overlay" role="dialog" aria-modal="true" aria-label={settings.auroraName || 'Aurora AI'}>
    <button className="ref-tool-backdrop" onClick={onClose} aria-label="Close Aurora AI" />
    <section className={`ref-aurora-panel${hasConversation ? ' has-conversation' : ''}`}>
      <div className="ref-aurora-grabber" aria-hidden="true" />
      <header className="ref-tool-head ref-aurora-head">
        <div className="ref-aurora-title">
          <span><Sparkles /> LUCKGEM COMPANION</span>
          <h2>{settings.auroraName || 'Aurora AI'}</h2>
          <small><i /> {contextLabel}{status ? ` · ${status.configured ? 'Groq' : 'Local'}` : ''}</small>
        </div>
        <div className="ref-aurora-head-actions"><button onClick={reset}>New chat</button><button className="ref-aurora-close" onClick={onClose} aria-label="Close Aurora AI"><X /></button></div>
      </header>

      <div className="ref-aurora-intents" aria-label="Aurora shortcuts">
        <button onClick={() => send(undefined, 'Help me find jewellery for an occasion')}><Search /><span>Find a piece<small>Occasion, style & budget</small></span></button>
        <button onClick={() => send(undefined, 'Help me choose a gemstone')}><Gem /><span>Choose a stone<small>Colour, origin & treatment</small></span></button>
        <button onClick={() => send(undefined, 'How can I customize a jewellery piece?')}><WandSparkles /><span>Customize<small>Stone, metal & setting</small></span></button>
        <button onClick={() => send(undefined, 'I want to speak to the studio')}><MessageCircle /><span>Studio help<small>Quote or consultation</small></span></button>
      </div>

      <div className="ref-aurora-messages">
        {messages.map((message, index) => <article className={message.role} key={`${message.role}-${index}`}>
          <div className="ref-aurora-avatar">{message.role === 'aurora' ? <Sparkles /> : 'YOU'}</div>
          <div className="ref-aurora-message-body">
            <p>{message.text}</p>
            {message.matches?.length ? <div className="ref-aurora-matches">{message.matches.map((match) => <Link key={`${match.type}-${match.id}`} to={match.url} onClick={onClose}>{match.image && <SmartImage src={match.image} alt={match.title} fallbackLabel="Reference image unavailable" />}<span><small>{match.type}</small><strong>{match.title}</strong><em>{match.meta}</em></span><ArrowRight /></Link>)}</div> : null}
            {message.actions?.length ? <div className="ref-aurora-actions">{message.actions.map((action) => action.type === 'link' && action.url ? <Link key={action.label} to={action.url} onClick={onClose}>{action.label}<ArrowRight /></Link> : <button key={action.label} onClick={() => handleAction(action)}>{action.label}<ArrowRight /></button>)}</div> : null}
            {message.suggestions?.length ? <div className="ref-aurora-followups">{message.suggestions.slice(0, 4).map((suggestion) => <button key={suggestion} onClick={() => send(undefined, suggestion)}>{suggestion}</button>)}</div> : null}
          </div>
        </article>)}
        {loading && <article className="aurora"><div className="ref-aurora-avatar"><Sparkles /></div><div><p>Looking through LuckGem jewellery, gemstones and guidance…</p></div></article>}
        <div ref={end} />
      </div>

      <div className="ref-aurora-composer-shell">
        <form className="ref-aurora-form" onSubmit={(event) => send(event)}>
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about a piece, stone, budget…" aria-label="Ask Aurora" />
          <button disabled={loading || !input.trim()} aria-label="Send"><ArrowRight /></button>
        </form>
        <small className="ref-aurora-note"><Sparkles /> AI guidance from LuckGem’s published catalogue. Studio confirms final availability and price.</small>
      </div>
    </section>
  </div>;
}

'@ | Set-Content $target -Encoding UTF8

# Write src/components/JewelleryFinder.tsx
$target = Join-Path $root 'src\components\JewelleryFinder.tsx'
New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
@'
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Gem, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../App';
import type { Product } from '../types';
import SmartImage from './SmartImage';

type FinderSeed = { occasion?: string; jewelleryType?: string; gemstone?: string; budget?: string; colour?: string; style?: string; metal?: string; shape?: string };
type Props = { open: boolean; onClose: () => void; initial?: FinderSeed };

type FinderState = {
  occasion: string;
  type: string;
  gemstone: string;
  budget: string;
};

const OCCASIONS = ['Any occasion', 'Engagement', 'Wedding', 'Anniversary', 'Gift', 'Heirloom', 'For myself'];
const TYPES = ['Any jewellery', 'Ring', 'Earrings', 'Necklace / pendant', 'Bracelet'];
const BUDGETS = ['Any budget', 'Under 1,500', '1,500–3,000', '3,000–5,000', '5,000+'];

function searchable(product: Product) {
  return [product.title, product.category, product.label, product.gemstone, product.description, product.longDescription, product.shape, product.setting, product.metal]
    .filter(Boolean).join(' ').toLowerCase();
}

function typeMatch(product: Product, type: string) {
  if (type === 'Any jewellery') return true;
  const text = `${product.category} ${product.title}`.toLowerCase();
  if (type === 'Ring') return text.includes('ring') || text.includes('band');
  if (type === 'Earrings') return text.includes('earring');
  if (type === 'Necklace / pendant') return text.includes('necklace') || text.includes('pendant');
  if (type === 'Bracelet') return text.includes('bracelet') || text.includes('bangle');
  return true;
}

function budgetMatch(product: Product, budget: string) {
  const price = Number(product.price || 0);
  if (budget === 'Any budget' || !price) return true;
  if (budget === 'Under 1,500') return price < 1500;
  if (budget === '1,500–3,000') return price >= 1500 && price <= 3000;
  if (budget === '3,000–5,000') return price > 3000 && price <= 5000;
  if (budget === '5,000+') return price > 5000;
  return true;
}

export default function JewelleryFinder({ open, onClose, initial = {} }: Props) {
  const { products } = useContent();
  const [filters, setFilters] = useState<FinderState>({ occasion: OCCASIONS[0], type: TYPES[0], gemstone: 'Any gemstone', budget: BUDGETS[0] });
  const [query, setQuery] = useState('');

  const gemstones = useMemo(() => ['Any gemstone', ...Array.from(new Set(products.map((product) => product.gemstone).filter(Boolean))).slice(0, 16)], [products]);

  useEffect(() => {
    if (!open || !initial) return;
    const occasionText = String(initial.occasion || '').toLowerCase();
    const typeText = String(initial.jewelleryType || '').toLowerCase();
    const budgetText = String(initial.budget || '');
    const occasion = OCCASIONS.find((value) => occasionText && value.toLowerCase().includes(occasionText)) || (/(proposal|engagement)/.test(occasionText) ? 'Engagement' : /(wedding|marriage)/.test(occasionText) ? 'Wedding' : 'Any occasion');
    const type = /earring|stud|hoop/.test(typeText) ? 'Earrings' : /pendant|necklace/.test(typeText) ? 'Necklace / pendant' : /bracelet|bangle/.test(typeText) ? 'Bracelet' : /ring|band/.test(typeText) ? 'Ring' : 'Any jewellery';
    const numericBudget = Number((budgetText.match(/[0-9][0-9,]*/) || ['0'])[0].replace(/,/g, ''));
    const budget = numericBudget ? (numericBudget < 1500 ? 'Under 1,500' : numericBudget <= 3000 ? '1,500–3,000' : numericBudget <= 5000 ? '3,000–5,000' : '5,000+') : 'Any budget';
    const gem = initial.gemstone ? gemstones.find((value) => value.toLowerCase().includes(String(initial.gemstone).toLowerCase())) || 'Any gemstone' : 'Any gemstone';
    setFilters({ occasion, type, gemstone: gem, budget });
    setQuery([initial.colour, initial.style, initial.metal, initial.shape].filter(Boolean).join(' '));
  }, [open, initial, gemstones]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .map((product) => {
        const text = searchable(product);
        let score = product.featured ? 2 : 0;
        if (q) {
          const words = q.split(/\s+/).filter((word) => word.length > 2);
          score += words.reduce((total, word) => total + (text.includes(word) ? 4 : 0), 0);
          if (!words.some((word) => text.includes(word))) score -= 8;
        }
        if (filters.occasion !== 'Any occasion') {
          const occasion = filters.occasion.toLowerCase();
          if (text.includes(occasion)) score += 5;
          else if (occasion === 'engagement' && text.includes('ring')) score += 3;
          else if (occasion === 'wedding' && (text.includes('ring') || text.includes('band'))) score += 3;
          else if (occasion === 'heirloom' && (text.includes('heirloom') || text.includes('redesign'))) score += 3;
        }
        if (!typeMatch(product, filters.type)) score -= 12;
        if (filters.gemstone !== 'Any gemstone') {
          if (product.gemstone.toLowerCase().includes(filters.gemstone.toLowerCase())) score += 7;
          else score -= 12;
        }
        if (!budgetMatch(product, filters.budget)) score -= 10;
        return { product, score };
      })
      .filter(({ score }) => score > -6)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(({ product }) => product);
  }, [products, query, filters]);

  if (!open) return null;

  return <div className="ref-tool-overlay" role="dialog" aria-modal="true" aria-label="Find jewellery">
    <button className="ref-tool-backdrop" onClick={onClose} aria-label="Close finder" />
    <section className="ref-finder-panel">
      <header className="ref-tool-head">
        <div><span>JEWELLERY FINDER</span><h2>Find a useful starting point.</h2></div>
        <button onClick={onClose} aria-label="Close finder"><X /></button>
      </header>

      <div className="ref-finder-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try “oval blue sapphire ring”" /></div>

      <div className="ref-finder-filters">
        <label><span>Occasion</span><select value={filters.occasion} onChange={(event) => setFilters({ ...filters, occasion: event.target.value })}>{OCCASIONS.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label><span>Jewellery</span><select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>{TYPES.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label><span>Gemstone</span><select value={filters.gemstone} onChange={(event) => setFilters({ ...filters, gemstone: event.target.value })}>{gemstones.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label><span>Budget</span><select value={filters.budget} onChange={(event) => setFilters({ ...filters, budget: event.target.value })}>{BUDGETS.map((value) => <option key={value}>{value}</option>)}</select></label>
      </div>

      <div className="ref-finder-result-head"><div><SlidersHorizontal /><span>{results.length} useful matches</span></div><small>Prices shown apply only to the published specification.</small></div>
      <div className="ref-finder-results">
        {results.length ? results.map((product) => <Link to={`/designs/${product.slug || product.id}`} onClick={onClose} className="ref-finder-result" key={product.id}>
          <SmartImage src={product.image} alt={product.title} fallbackLabel="Jewellery image unavailable" />
          <div><small>{product.category}</small><strong>{product.title}</strong><span>{product.gemstone} · {product.shape}</span></div>
          <ArrowRight />
        </Link>) : <div className="ref-finder-empty"><Gem /><strong>No exact match yet.</strong><p>Try a broader filter or ask Aurora AI to help translate what you have in mind.</p></div>}
      </div>
    </section>
  </div>;
}

'@ | Set-Content $target -Encoding UTF8

# Write src/components/QuickInquiry.tsx
$target = Join-Path $root 'src\components\QuickInquiry.tsx'
New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
@'
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Mail, MessageCircle, X } from 'lucide-react';
import { api, whatsappUrl } from '../lib/api';
import { useContent } from '../App';

type InquiryAction = 'general' | 'purchase' | 'custom-quote' | 'gem-custom' | 'journey';
type ItemType = 'product' | 'gem' | 'journey' | 'general';

type Props = {
  open: boolean;
  onClose: () => void;
  subject?: string;
  itemId?: string;
  itemType?: ItemType;
  requestedAction?: InquiryAction;
  configuration?: Record<string, string | number | boolean | null>;
  sourcePrice?: number;
  currency?: string;
  initialBudget?: string;
  initialNote?: string;
};

export default function QuickInquiry({
  open,
  onClose,
  subject = 'Private consultation',
  itemId = '',
  itemType = 'general',
  requestedAction = 'general',
  configuration = {},
  sourcePrice,
  currency = 'USD',
  initialBudget = '',
  initialNote = '',
}: Props) {
  const { settings } = useContent();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState('');
  const [reference, setReference] = useState('');
  const [sending, setSending] = useState(false);

  const configurationLines = useMemo(
    () => Object.entries(configuration).filter(([, value]) => value !== '' && value != null),
    [configuration],
  );

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setStatus('');
      setReference('');
      if (initialBudget) setBudget(initialBudget);
      if (initialNote) setNote(initialNote);
    }
  }, [open, initialBudget, initialNote]);

  if (!open) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setStatus('Please add your name.');
    if (!email.trim() && !phone.trim()) return setStatus('Add an email address or phone number so the studio can reply.');
    if (['custom-quote', 'gem-custom'].includes(requestedAction) && !email.trim()) return setStatus('Please add an email address so the studio can send your quotation.');

    setSending(true);
    setStatus('Sending your brief…');
    try {
      const response = await api<{ ok: boolean; id: string; mail?: { delivered?: boolean; reason?: string } }>('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          type: 'website',
          requestedAction,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject,
          message: note.trim(),
          itemId,
          itemType,
          sourcePrice: sourcePrice || undefined,
          currency,
          configuration: { ...configuration, ...(budget.trim() ? { Budget: budget.trim() } : {}), ...(deadline ? { 'Required by': deadline } : {}) },
        }),
      });
      setReference(response.id);
      setStatus(response.mail?.delivered === false
        ? 'Your enquiry is saved in the LuckGem studio. Email delivery is not configured yet, so the team will see it in Admin.'
        : 'Your enquiry has been sent to the LuckGem studio.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The enquiry could not be sent.');
    } finally {
      setSending(false);
    }
  }

  function openWhatsApp() {
    const extraLines = [...configurationLines, ...(budget.trim() ? [['Budget', budget.trim()] as [string, string]] : []), ...(deadline ? [['Required by', deadline] as [string, string]] : [])];
    const lines = extraLines.map(([key, value]) => `${key}: ${String(value)}`).join('\n');
    const message = `Hello LuckGem, I’m ${name.trim() || 'getting in touch'}.\n\nEnquiry: ${subject}\n${reference ? `Reference: ${reference}\n` : ''}${itemId ? `Item: ${itemId}\n` : ''}${lines ? `\nConfiguration\n${lines}\n` : ''}${note ? `\nNotes: ${note.trim()}` : ''}`;
    window.open(whatsappUrl(settings.whatsappNumber, message), '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="quick-modal" role="dialog" aria-modal="true" aria-labelledby="quick-title">
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close inquiry"><X /></button>
        <span className="eyebrow">Private studio enquiry</span>
        <h2 id="quick-title">Send the brief as it is.</h2>
        <p>The studio receives the exact product or gemstone reference and any options you selected. Custom pricing is confirmed by email.</p>

        {configurationLines.length > 0 && (
          <div className="inquiry-summary">
            {configurationLines.map(([key, value]) => <span key={key}><small>{key}</small><strong>{String(value)}</strong></span>)}
          </div>
        )}

        <form onSubmit={submit} className="quick-form">
          <label>Your name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" autoFocus /></label>
          <div className="quick-form-row">
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Phone <span>(optional)</span><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+94…" /></label>
          </div>
          <div className="quick-form-row"><label>Budget <span>(optional)</span><input value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="e.g. USD 3,000–4,000" /></label><label>Required by <span>(optional)</span><input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} /></label></div>
          <label>Anything else? <span>(optional)</span><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Occasion, deadline, colour preference, budget or anything the studio should know…" rows={4} /></label>
          {!reference ? (
            <button className="button button-dark" type="submit" disabled={sending}><Mail size={18} /> {sending ? 'Sending…' : 'Send enquiry to studio'}</button>
          ) : (
            <div className="inquiry-success-actions">
              <button className="button button-dark" type="button" onClick={openWhatsApp}><MessageCircle size={18} /> Continue on WhatsApp</button>
              <button className="button button-ghost" type="button" onClick={onClose}>Done</button>
            </div>
          )}
          <small className={status && /please|could not/i.test(status) ? 'form-error' : ''}>{status || 'Your enquiry is stored in the private Admin inbox before any email is sent.'}</small>
          {reference && <small className="inquiry-reference">Reference {reference}</small>}
        </form>
      </section>
    </div>
  );
}

'@ | Set-Content $target -Encoding UTF8

# Write src/components/Header.tsx
$target = Join-Path $root 'src\components\Header.tsx'
New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
@'
import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, MessageCircle, Search, Sparkles, X } from 'lucide-react';
import QuickInquiry from './QuickInquiry';
import JewelleryFinder from './JewelleryFinder';
import AuroraAI, { type AuroraMemory } from './AuroraAI';
import { useContent } from '../App';

type LinkTuple = [string, string];
type NavGroup = { title: string; links: LinkTuple[] };
type NavItem = { label: string; href: string; groups?: NavGroup[] };

export default function Header() {
  const { settings } = useContent();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderSeed, setFinderSeed] = useState<AuroraMemory>({});
  const [inquirySeed, setInquirySeed] = useState<AuroraMemory>({});
  const [auroraOpen, setAuroraOpen] = useState(false);
  const [openNav, setOpenNav] = useState('');

  const items = useMemo<NavItem[]>(() => {
    const list: NavItem[] = [];
    if (settings.features.products) list.push({
      label: 'Jewellery', href: '/designs', groups: [
        { title: 'Shop', links: [['All jewellery', '/designs'], ['Engagement rings', '/designs?category=Engagement%20Rings'], ['Gemstone rings', '/designs?category=Gemstone%20Rings'], ['One-of-one', '/designs?q=one-of-one']] },
        { title: 'Explore', links: [['Made to order', '/create#catalogue-led'], ['How customization works', '/create#workflow'], ['Occasions', '/occasions']] },
      ],
    });
    if (settings.features.gems) list.push({
      label: 'Gemstones', href: '/gemstones', groups: [
        { title: 'Stones', links: [['All gemstones', '/gemstones'], ['Ceylon sapphire', '/gemstones?q=sapphire'], ['Ruby', '/gemstones?q=ruby'], ['Spinel', '/gemstones?q=spinel']] },
        { title: 'Knowledge', links: [['4Cs + 3', '/learn#four-cs-plus-three'], ['Treatment & origin', '/learn#plus-three'], ['Build around a stone', '/create#stone-led']] },
      ],
    });
    list.push({
      label: 'Create', href: '/create', groups: [
        { title: 'Start', links: [['Customize a reference', '/create#catalogue-led'], ['Start with a gemstone', '/create#stone-led'], ['Bring your own idea', '/create#reference-led']] },
        { title: 'Studio', links: [['Quote workflow', '/create#workflow'], ['Craft & provenance', '/craft'], ['Aftercare', '/aftercare']] },
      ],
    });
    if (settings.features.learn !== false) list.push({
      label: 'Learn', href: '/learn', groups: [
        { title: 'Gem knowledge', links: [['The 4Cs + 3', '/learn#four-cs-plus-three'], ['Gemstone guides', '/learn#gemstones'], ['Certification', '/learn#plus-three']] },
        { title: 'Jewellery', links: [['Settings & construction', '/learn#jewellery'], ['Metals & sizing', '/learn#jewellery'], ['Journal', '/journal']] },
      ],
    });
    list.push({
      label: 'Our world', href: settings.features.journeys ? '/journeys' : '/about', groups: [
        { title: 'Sri Lanka', links: [['Our story', '/about'], ...(settings.features.journeys ? [['Private gem journeys', '/journeys'] as LinkTuple] : []), ['Occasions', '/occasions'], ['Contact', '/contact']] },
      ],
    });
    return list;
  }, [settings.features]);

  useEffect(() => {
    setMobileOpen(false);
    setOpenNav('');
  }, [location.pathname, location.search]);

  useEffect(() => {
    const openFinder = (event: Event) => { setFinderSeed((event as CustomEvent<{ memory?: AuroraMemory }>).detail?.memory || {}); setFinderOpen(true); };
    const openAurora = () => setAuroraOpen(true);
    const openInquiry = (event: Event) => { setInquirySeed((event as CustomEvent<{ memory?: AuroraMemory }>).detail?.memory || {}); setInquiryOpen(true); };
    window.addEventListener('luckgem:open-finder', openFinder);
    window.addEventListener('luckgem:open-aurora', openAurora);
    window.addEventListener('luckgem:open-inquiry', openInquiry);
    return () => {
      window.removeEventListener('luckgem:open-finder', openFinder);
      window.removeEventListener('luckgem:open-aurora', openAurora);
      window.removeEventListener('luckgem:open-inquiry', openInquiry);
    };
  }, []);

  useEffect(() => {
    const modalOpen = mobileOpen || finderOpen || auroraOpen;
    if (!modalOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false); setFinderOpen(false); setAuroraOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen, finderOpen, auroraOpen]);

  return <>
    <header className="ref-header" aria-label="LuckGem navigation">
      <div className="ref-header-pill">
        <Link to="/" className="ref-brand" aria-label={`${settings.brandName} home`}>
          <img src="/assets/brand/luckgem-wordmark.webp" alt={`${settings.brandName} logo`} />
        </Link>

        <nav className="ref-desktop-nav" aria-label="Primary">
          {items.map((item) => (
            <div className="ref-nav-item" key={item.label} onMouseEnter={() => setOpenNav(item.label)} onMouseLeave={() => setOpenNav('')}>
              <NavLink className={({ isActive }) => isActive ? 'ref-nav-link active' : 'ref-nav-link'} to={item.href} onFocus={() => setOpenNav(item.label)}>
                {item.label}{item.groups && <ChevronDown size={14} strokeWidth={1.8} />}
              </NavLink>
              {item.groups && <div className={`ref-dropdown ${openNav === item.label ? 'open' : ''}`}>
                <div className={`ref-dropdown-grid ${item.groups.length === 1 ? 'single-group' : ''}`}>
                  {item.groups.map((group) => <div className="ref-dropdown-group" key={group.title}>
                    <small>{group.title}</small>
                    {group.links.map(([label, href]) => <Link key={href + label} to={href}>{label}<ArrowUpRight size={14} /></Link>)}
                  </div>)}
                  <Link className="ref-dropdown-feature" to="/create">
                    <span>PRIVATE STUDIO</span>
                    <strong>Change the stone, proportions or metal.</strong>
                    <small>Custom specifications move into a private quote.</small>
                    <ArrowUpRight size={18} />
                  </Link>
                </div>
              </div>}
            </div>
          ))}
        </nav>

        <div className="ref-header-actions">
          {settings.features.finder !== false && <button className="ref-header-tool" onClick={() => setFinderOpen(true)}><Search /> <span>Find jewellery</span></button>}
          {settings.features.aurora !== false && <button className="ref-header-tool aurora" onClick={() => setAuroraOpen(true)}><Sparkles /> <span>{settings.auroraName || 'Aurora AI'}</span></button>}
          <button className="ref-header-enquire" onClick={() => setInquiryOpen(true)}><MessageCircle /> <span>Enquire</span></button>
          <button className="ref-mobile-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
        </div>
      </div>
    </header>

    <aside className={`ref-mobile-menu ${mobileOpen ? 'open' : ''}`} aria-hidden={!mobileOpen}>
      <div className="ref-mobile-menu-top">
        <img src="/assets/brand/luckgem-wordmark.webp" alt={settings.brandName} />
        <button onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X /></button>
      </div>
      <div className="ref-mobile-menu-tools">
        {settings.features.finder !== false && <button onClick={() => { setMobileOpen(false); setFinderOpen(true); }}><Search /><span>Find jewellery</span><ArrowUpRight /></button>}
        {settings.features.aurora !== false && <button onClick={() => { setMobileOpen(false); setAuroraOpen(true); }}><Sparkles /><span>{settings.auroraName || 'Aurora AI'}</span><ArrowUpRight /></button>}
      </div>
      <div className="ref-mobile-menu-links">
        {items.map((item, index) => <Link key={item.href} to={item.href}><small>{String(index + 1).padStart(2, '0')}</small><span>{item.label}</span><ArrowUpRight /></Link>)}
        <Link to="/contact"><small>{String(items.length + 1).padStart(2, '0')}</small><span>Contact</span><ArrowUpRight /></Link>
      </div>
      <div className="ref-mobile-menu-foot">
        <p>{settings.tagline}</p>
        <button onClick={() => { setMobileOpen(false); setInquiryOpen(true); }}>Start a private enquiry <ArrowUpRight /></button>
      </div>
    </aside>

    <JewelleryFinder open={finderOpen} onClose={() => setFinderOpen(false)} initial={finderSeed} />
    <AuroraAI open={auroraOpen} onClose={() => setAuroraOpen(false)} />
    <QuickInquiry open={inquiryOpen} onClose={() => setInquiryOpen(false)} subject={Object.values(inquirySeed).some(Boolean) ? 'Aurora-assisted private enquiry' : 'Private consultation'} initialBudget={inquirySeed.budget || ''} initialNote={inquirySeed.notes || ''} configuration={Object.fromEntries(Object.entries({ Occasion: inquirySeed.occasion, Recipient: inquirySeed.recipient, Jewellery: inquirySeed.jewelleryType, Gemstone: inquirySeed.gemstone, Colour: inquirySeed.colour, Style: inquirySeed.style, Metal: inquirySeed.metal, Shape: inquirySeed.shape, Origin: inquirySeed.origin, Treatment: inquirySeed.treatment, Timeline: inquirySeed.timeline, 'Ring size': inquirySeed.ringSize }).filter(([, value]) => Boolean(value))) as Record<string, string>} />
  </>;
}

'@ | Set-Content $target -Encoding UTF8

# Register the new tool-calling Aurora routes before the legacy handlers.
$indexPath = Join-Path $root "server\index.js"
$index = Get-Content $indexPath -Raw

$importLine = "import { createAuroraHandlers } from './aurora-engine.js';"
if (-not $index.Contains($importLine)) {
  $index = $index.Replace("import sharp from 'sharp';", "import sharp from 'sharp';`r`n$importLine")
}

if (-not $index.Contains("const auroraHandlers = createAuroraHandlers({ dataDir });")) {
  $anchor = "app.use('/api', apiLimiter);"
  if (-not $index.Contains($anchor)) { throw "Could not find API limiter registration in server/index.js" }
  $registration = @"
app.use('/api', apiLimiter);

// Aurora 4.7: Groq tool-calling companion is registered before the legacy Aurora route below.
const auroraHandlers = createAuroraHandlers({ dataDir });
app.get('/api/aurora/status', auroraHandlers.status);
app.post('/api/aurora', auroraLimiter, auroraHandlers.chat);
"@
  $index = $index.Replace($anchor, $registration.TrimEnd())
}
Set-Content $indexPath $index -Encoding UTF8

Write-Host "`nAurora 4.7 files installed." -ForegroundColor Green
Write-Host "Running TypeScript check..." -ForegroundColor Cyan
& npm run check
if ($LASTEXITCODE -ne 0) { throw "npm run check failed. Restore from $backup if needed." }

Write-Host "Running full preflight..." -ForegroundColor Cyan
& npm run preflight
if ($LASTEXITCODE -ne 0) { throw "npm run preflight failed. Restore from $backup if needed." }

Write-Host "`nAurora 4.7 is ready." -ForegroundColor Green
Write-Host "Start the site with: npm run dev" -ForegroundColor Yellow
