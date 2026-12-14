import { chromium } from 'playwright-core';
import http from 'node:http';

const TOKEN = process.argv[2];
const APP = 'http://localhost:3000';
const EMBED = `${APP}/embed/f/${TOKEN}`;

// Serve the host page from 127.0.0.1 so the iframe is genuinely cross-origin,
// the same relationship the w3schools editor creates.
const HOST_PORT = 8099;
const page_html = `<!doctype html><html><body><h3>host page</h3>
<iframe src="${EMBED}" width="100%" height="640" loading="lazy"
  allow="clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe>
</body></html>`;
const server = http.createServer((_q, res) => { res.writeHead(200, {'Content-Type':'text/html'}); res.end(page_html); });
await new Promise(r => server.listen(HOST_PORT, '127.0.0.1', r));

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const ctx = await browser.newContext();
const page = await ctx.newPage();

let frameNavigations = 0;
const consoleErrors = [];
const failed = [];

page.on('framenavigated', f => {
  if (f !== page.mainFrame() && f.url().includes('/embed/f/')) {
    frameNavigations++;
    console.log(`  [frame navigated #${frameNavigations}] ${f.url().slice(0,80)}`);
  }
});
page.on('console', m => {
  if (m.type() === 'error' || m.type() === 'warning') consoleErrors.push(`${m.type()}: ${m.text().slice(0,300)}`);
});
page.on('requestfailed', r => failed.push(`${r.failure()?.errorText}  ${r.url().slice(0,110)}`));

console.log(`Loading host page http://127.0.0.1:${HOST_PORT} with iframe -> ${EMBED}`);
await page.goto(`http://127.0.0.1:${HOST_PORT}`, { waitUntil: 'load' });

// Watch what the iframe shows over 30s.
for (const t of [3, 8, 15, 25, 35]) {
  await page.waitForTimeout(t === 3 ? 3000 : 5000 + (t > 15 ? 5000 : 0));
  const frame = page.frames().find(f => f.url().includes('/embed/f/'));
  let text = '(iframe gone)';
  try { text = frame ? (await frame.locator('body').innerText()).replace(/\s+/g,' ').slice(0,120) : '(no frame)'; } catch (e) { text = '(read failed: ' + e.message.slice(0,60) + ')'; }
  console.log(`  t≈${t}s  navigations=${frameNavigations}  body="${text}"`);
}

console.log('\n--- console errors/warnings ---');
console.log(consoleErrors.length ? consoleErrors.slice(0,15).join('\n') : '  none');
console.log('\n--- failed requests ---');
console.log(failed.length ? failed.slice(0,15).join('\n') : '  none');

await browser.close();
server.close();
