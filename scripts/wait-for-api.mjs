const url = process.env.API_HEALTH_URL || 'http://127.0.0.1:8787/api/health';
const deadline = Date.now() + 20_000;
let lastError = '';

while (Date.now() < deadline) {
  try {
    const response = await fetch(url);
    if (response.ok) {
      console.log(`API ready: ${url}`);
      process.exit(0);
    }
    lastError = `HTTP ${response.status}`;
  } catch (error) {
    lastError = error?.message || String(error);
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}

console.error(`API did not become ready within 20 seconds (${lastError}).`);
process.exit(1);
