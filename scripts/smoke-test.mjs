import { spawn } from 'node:child_process';
import process from 'node:process';
import fs from 'node:fs';
import path from 'node:path';

const port = 8799;
const password = 'luckgem-smoke-password';
const inquiriesFile = path.join(process.cwd(), 'server', 'data', 'inquiries.json');
const originalInquiries = fs.readFileSync(inquiriesFile, 'utf8');

const child = spawn(process.execPath, ['server/index.js'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port), NODE_ENV: 'production', ADMIN_PASSWORD: password, ADMIN_SECRET: 'luckgem-smoke-secret-please-replace-1234567890', SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let output = '';
child.stdout.on('data', (chunk) => { output += chunk; });
child.stderr.on('data', (chunk) => { output += chunk; });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stop = () => child.kill('SIGTERM');

try {
  for (let i = 0; i < 30; i += 1) {
    await wait(250);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (response.ok) break;
    } catch {}
    if (i === 29) throw new Error(`Server did not become healthy.\n${output}`);
  }

  const health = await fetch(`http://127.0.0.1:${port}/api/health`).then((res) => res.json());
  if (!health.ok) throw new Error('Health endpoint did not report ok.');

  const content = await fetch(`http://127.0.0.1:${port}/api/content`).then((res) => res.json());
  for (const key of ['products', 'gems', 'journeys', 'posts', 'pages', 'reviews']) {
    if (!Array.isArray(content[key])) throw new Error(`Public content is missing ${key}.`);
  }
  if (!content.products.every((product) => Array.isArray(product.metalOptions) && product.customizable !== false)) throw new Error('Product configurator data is incomplete.');
  if (!content.gems.every((gem) => Array.isArray(gem.jewelleryTypeOptions) && gem.customizable !== false)) throw new Error('Gem configurator data is incomplete.');

  const inquiryResponse = await fetch(`http://127.0.0.1:${port}/api/inquiries`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      type: 'website', requestedAction: 'custom-quote', name: 'Smoke Test Customer', email: 'customer@example.com', subject: 'Smoke test custom ring', itemType: 'product', itemId: content.products[0]?.id || 'test', currency: 'USD', configuration: { Metal: 'Platinum', 'Stone size': '1.50–2.00 ct' },
    }),
  });
  if (!inquiryResponse.ok) throw new Error(`Inquiry creation failed (${inquiryResponse.status}).`);
  const inquiry = await inquiryResponse.json();
  if (!inquiry.id) throw new Error('Inquiry did not return a reference.');

  const login = await fetch(`http://127.0.0.1:${port}/api/admin/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }),
  });
  if (!login.ok) throw new Error(`Admin login failed (${login.status}).`);
  const { token } = await login.json();

  const snapshot = await fetch(`http://127.0.0.1:${port}/api/admin/snapshot`, { headers: { authorization: `Bearer ${token}` } });
  if (!snapshot.ok) throw new Error(`Admin snapshot failed (${snapshot.status}).`);
  const dashboard = await snapshot.json();
  if (!dashboard.settings || !Array.isArray(dashboard.media) || !Array.isArray(dashboard.reviews)) throw new Error('Admin snapshot is incomplete.');
  if (!dashboard.inquiries.some((item) => item.id === inquiry.id && item.configuration?.Metal === 'Platinum')) throw new Error('Structured inquiry was not visible in Admin.');

  const quote = await fetch(`http://127.0.0.1:${port}/api/admin/inquiries/${encodeURIComponent(inquiry.id)}/quote`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ amount: 3450, items: [{ label: 'Centre stone', amount: 2200 }, { label: 'Setting and production', amount: 1250 }], currency: 'USD', production: '6–8 weeks', deposit: '50%', notes: 'Smoke test quotation' }),
  });
  if (!quote.ok) throw new Error(`Quote save failed (${quote.status}).`);
  const quoteData = await quote.json();
  if (quoteData.inquiry?.quote?.amount !== 3450 || quoteData.inquiry?.quote?.items?.length !== 2) throw new Error('Quote was not stored on the inquiry.');
  if (!quoteData.inquiry?.quoteToken) throw new Error('Private quote token was not created.');

  const publicQuote = await fetch(`http://127.0.0.1:${port}/api/quotes/${encodeURIComponent(quoteData.inquiry.quoteToken)}`);
  if (!publicQuote.ok) throw new Error(`Private quote page API failed (${publicQuote.status}).`);
  const publicQuoteData = await publicQuote.json();
  if (publicQuoteData.quote?.amount !== 3450) throw new Error('Private quote response is incomplete.');
  const acceptance = await fetch(`http://127.0.0.1:${port}/api/quotes/${encodeURIComponent(quoteData.inquiry.quoteToken)}/accept`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  if (!acceptance.ok) throw new Error(`Quote acceptance failed (${acceptance.status}).`);

  const knownPath = `/designs/${encodeURIComponent(content.products[0]?.slug || content.products[0]?.id)}`;
  const spa = await fetch(`http://127.0.0.1:${port}${knownPath}`);
  if (!spa.ok || !(spa.headers.get('content-type') || '').includes('text/html')) throw new Error('Known SPA route fallback failed.');
  const missing = await fetch(`http://127.0.0.1:${port}/this-page-should-not-exist`);
  if (missing.status !== 404) throw new Error(`Unknown public route should return 404, received ${missing.status}.`);
  const sitemap = await fetch(`http://127.0.0.1:${port}/sitemap.xml`);
  if (!sitemap.ok || !(await sitemap.text()).includes('<urlset')) throw new Error('Dynamic sitemap failed.');

  console.log('LuckGem smoke test passed.');
  console.log(JSON.stringify({ health: health.version, products: content.products.length, gems: content.gems.length, journeys: content.journeys.length, posts: content.posts.length, reviewProfiles: dashboard.reviews.length, inquiry: inquiry.id }, null, 2));
} finally {
  stop();
  await wait(150);
  fs.writeFileSync(inquiriesFile, originalInquiries, 'utf8');
}
