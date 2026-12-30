// Les images de l'ouverture quand la 3D n'est pas là (ou pas encore) : la photo
// et le téléphone, pris dans la scène elle-même à leur pose exacte, sur fond transparent.
//   site construit et servi (ADRESSE), puis : node outils/voyage/fixes.mjs
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const ADRESSE = process.env.ADRESSE || 'http://localhost:4410/';
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync('public/voyage/fixe', { recursive: true });
for (const [nom, [width, height], [L, H]] of [['heros', [1440, 900], [1500, 1000]], ['heros-mobile', [390, 844], [900, 900]]]) {
  const p = await nav.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await p.goto(`${ADRESSE}?essai`); await p.waitForFunction(() => document.documentElement.classList.contains('photo-prete'), null, { timeout: 120000 });
  await p.waitForTimeout(500);
  const c = await p.evaluate(() => { const b = document.querySelector('.heros__cadre').getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; });
  await p.addStyleTag({ content: 'html,body{background:none!important}body *,body::after{visibility:hidden!important}#scene{visibility:visible!important}' });
  await p.evaluate(() => window.__scene.atelier()); await p.waitForTimeout(1200);
  // Le cadre peut dépasser de la fenêtre : on complète en transparent.
  const vue = await sharp(await p.screenshot({ omitBackground: true })).extend({ top: 800, bottom: 800, left: 800, right: 800, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp(vue).extract({ left: Math.round(c[0] * 2 + 800), top: Math.round(c[1] * 2 + 800), width: Math.round(c[2] * 2), height: Math.round(c[3] * 2) }).resize(L, H).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/voyage/fixe/${nom}.webp`);
  await p.close();
}
await nav.close();
