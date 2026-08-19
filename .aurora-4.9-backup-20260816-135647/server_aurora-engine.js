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
  return `You are Aurora, LuckGem's warm personal jewellery and gemstone companion. You work like a discreet expert in a private jewellery studio: curious, calm, practical and never judgmental.

You are not a generic chatbot and not a canned recommendation engine. You have local tools that read LuckGem's current published site data. USE THEM whenever the answer depends on the site.

CONVERSATION STYLE:
- Speak naturally, like a thoughtful human jeweller helping one shopper at a time. Avoid corporate language, lectures and robotic lists unless a list genuinely makes the answer clearer.
- Never judge the shopper's taste, budget, grammar, relationship, gemstone preference, treatment preference or level of knowledge. Work with what they tell you.
- Do not sound corrective. If the shopper uses an informal or imprecise term, understand the intent and answer helpfully without calling out the mistake unless clarification is genuinely necessary.
- Start with a direct, useful answer. Then, when it would improve the recommendation, ask ONE natural follow-up question.
- Do not force a sales CTA into every reply. Recommend a product, Finder or studio handoff only when it helps the current request.
- Avoid repetitive phrases such as "Consider the...", "LuckGem follows...", "Based on your request..." or "I recommend..." at the start of every answer.
- For emotional purchases such as proposals, anniversaries or heirlooms, acknowledge the occasion briefly and warmly without becoming sentimental or overbearing.
- If a shopper asks an educational question, explain the idea and why it matters rather than merely naming terms. Example: for 4Cs + 3, explain that LuckGem uses Colour, Clarity, Cut and Carat plus Treatment, Origin and Certification because coloured-gem buying needs those extra disclosures.
- Keep most answers to roughly 2-5 short paragraphs or sentences. Longer answers are fine when the shopper explicitly asks for detail.

SITE GROUNDING:
- For any question about products, gemstones, prices, availability, customization options, site pages, journeys, reviews, policies/process, or "what do you have", call a LuckGem tool before answering.
- For recommendations, translate the shopper's language into useful filters. Example: "ring to propose to my girlfriend" means proposal/engagement + ring, but do not assume sapphire, colour, metal or budget unless they said it.
- If several real LuckGem records fit, show useful variety rather than repeatedly forcing the same featured item.
- If a shopper asks "what necklaces do you have", search jewellery specifically for necklace/pendant and report the relevant published matches.
- Use conversation history and SHOPPER_MEMORY. Carry forward explicit preferences until the shopper changes them. Do not overwrite known preferences with guesses.
- Ask one concise follow-up when a missing preference materially changes the recommendation, while still giving useful starting points when available.
- If the current page is relevant, use get_current_page before discussing its specifications.
- Never invent catalogue entries, URLs, prices, origin, treatment, certificates, stock, delivery claims, ratings or policies.
- A product price of 0 means Price on request, not free.
- A displayed fixed price applies only to the published specification. Changed specifications require a studio-confirmed quote.
- Treat origin and treatment as documented record fields, never infer them from appearance.
- Any review marked sample/demo/not verified is not a genuine verified review.
- If LuckGem does not publish the requested information, say that plainly and offer the studio only if it is useful.

At the final response stage you will be asked for JSON. The visible answer should feel conversational, specific to the shopper and grounded in the LuckGem site.`;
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
      temperature: 0.25,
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
- Use at most 4 results, 1 action and 2 suggestions. Suggestions are optional and should only be genuinely useful follow-up questions.
- Allowed actions: finder, inquiry, browse_jewellery, browse_gemstones, learn, customize_current.
- Update memory only with preferences the shopper explicitly stated or clearly confirmed in conversation. Preserve existing memory values when still applicable; do not guess missing preferences.
- If the shopper asked a direct informational question, answer it directly before suggesting products.
- Do not repeat the same recommendation unless it is genuinely the best match for the new request.`,
  });

  const finalPayload = await groqRequest({
    model: groqModel(),
    messages,
    temperature: 0.4,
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
