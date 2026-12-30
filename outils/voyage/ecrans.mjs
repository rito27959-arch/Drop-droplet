// Refait les écrans des appareils 3D (outils/voyage/Ecran.astro) dans les dix
// langues : public/voyage/ecrans/*.webp.
// Usage : node outils/voyage/ecrans.mjs   (Playwright : PLAYWRIGHT=/chemin/vers/playwright)
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const page = 'src/pages/[atelier].astro', dist = join(tmpdir(), 'atelier-ecrans');
copyFileSync('outils/voyage/atelier.astro', page);
try { execSync(`npx astro build --outDir ${dist}`, { stdio: 'inherit' }); } finally { rmSync(page); }
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const s = createServer(async (q, r) => { let u = decodeURI(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; try { const b = await readFile(dist + u); r.setHeader('content-type', TYPES[extname(u)] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(4397);
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1300, height: 1100 }, deviceScaleFactor: 2 });
mkdirSync('public/voyage/ecrans', { recursive: true });
for (const l of ['fr', 'en', 'de', 'es', 'it', 'pt', 'ru', 'zh', 'ar', 'hi']) {
  await p.goto(`http://localhost:4397/atelier-${l}/`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  for (const id of ['accueil', 'offre', 'arrivee', 'hote', 'ordi', 'ordi2']) await sharp(await (await p.$('#' + id)).screenshot()).resize(id.startsWith('ordi') ? 1280 : 640).webp({ quality: 82 }).toFile(`public/voyage/ecrans/${id}-${l}.webp`);
}
await nav.close(); s.close(); rmSync(dist, { recursive: true, force: true });
