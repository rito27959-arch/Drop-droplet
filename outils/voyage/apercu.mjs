// L'image de partage (public/apercu.png, 1200 × 630) : la scène d'ouverture,
// avec le nom de l'app à la place du titre : la même image pour les dix langues.
//   site construit et servi (ADRESSE), puis : node outils/voyage/apercu.mjs
import { createRequire } from 'node:module';
import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
  const [a, b] = document.querySelectorAll('.heros__l'); a.textContent = 'Droplet'; b.textContent = 'Drop.'; a.style.cssText = '--em:2.62;top:26px;--large-l:74vw;font-size:min(56svh, calc(74vw / 2.62))'; b.style.cssText = '--em:1.86;bottom:44px;font-size:min(56svh, calc(74vw / 2.62))';
  const s = document.createElement('style'); s.textContent = '.tete,.fil,.heros__sous,.heros__indice,#curseur,.heros__fixe{visibility:hidden!important}.heros__cadre{left:49%!important;top:58%!important;width:700px!important}'; document.head.append(s);
}));
await p.goto(`${process.env.ADRESSE || 'http://localhost:4410/'}?essai`); await p.waitForFunction(() => document.documentElement.classList.contains('photo-prete'), null, { timeout: 120000 }); await p.waitForTimeout(700);
await sharp(await p.screenshot()).png({ palette: true, quality: 92 }).toFile('public/apercu.png'); await nav.close();
