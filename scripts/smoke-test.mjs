import { spawn } from 'node:child_process';
import process from 'node:process';

const port = 8799;
const password = 'luckgem-smoke-password';
const child = spawn(process.execPath, ['server/index.js'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port), NODE_ENV: 'production', ADMIN_PASSWORD: password, ADMIN_SECRET: 'luckgem-smoke-secret-please-replace-1234567890' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let output = '';
child.stdout.on('data', (chunk) => { output += chunk; });
child.stderr.on('data', (chunk) => { output += chunk; });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stop = () => child.kill('SIGTERM');

try {
  for (let i = 0; i < 20; i += 1) {
    await wait(250);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (response.ok) break;
    } catch {}
    if (i === 19) throw new Error(`Server did not become healthy.\n${output}`);
  }

  const health = await fetch(`http://127.0.0.1:${port}/api/health`).then((res) => res.json());
  if (!health.ok) throw new Error('Health endpoint did not report ok.');

  const content = await fetch(`http://127.0.0.1:${port}/api/content`).then((res) => res.json());
  for (const key of ['products', 'gems', 'journeys', 'posts', 'pages']) {
    if (!Array.isArray(content[key])) throw new Error(`Public content is missing ${key}.`);
  }

  const login = await fetch(`http://127.0.0.1:${port}/api/admin/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }),
  });
  if (!login.ok) throw new Error(`Admin login failed (${login.status}).`);
  const { token } = await login.json();

  const snapshot = await fetch(`http://127.0.0.1:${port}/api/admin/snapshot`, { headers: { authorization: `Bearer ${token}` } });
  if (!snapshot.ok) throw new Error(`Admin snapshot failed (${snapshot.status}).`);
  const dashboard = await snapshot.json();
  if (!dashboard.settings || !Array.isArray(dashboard.media)) throw new Error('Admin snapshot is incomplete.');

  const spa = await fetch(`http://127.0.0.1:${port}/journal/test-route`);
  if (!spa.ok || !(spa.headers.get('content-type') || '').includes('text/html')) throw new Error('SPA route fallback failed.');

  console.log('LuckGem smoke test passed.');
  console.log(JSON.stringify({ health: health.version, products: content.products.length, gems: content.gems.length, journeys: content.journeys.length, posts: content.posts.length }, null, 2));
} finally {
  stop();
}
