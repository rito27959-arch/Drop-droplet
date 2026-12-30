// Le mouvement de l'accueil : une seule boucle (gsap.ticker), le défilement
// (Lenis, à la souris seulement), les avancements lus par le CSS, le geste
// « lancer la photo » et le moment « Coupez le Wi‑Fi ».
import gsap from 'gsap';
import Lenis from 'lenis';
import { calme, niveau, type Niveau } from './niveau';
import { ecouter, frapper, lancer, page, wifi, zones } from './bus';
import { jouer, reglerSon, sonActif } from './son';
import type { creerScene } from './scene/stage';
import { ACCENTS, debutLieu, T, tonVoyage } from '../../accueil/trajet';

const html = document.documentElement;
const fin = matchMedia('(pointer: fine)').matches;
let niv: Niveau = niveau();
let scene: Awaited<ReturnType<typeof creerScene>> | null = null;
let lenis: Lenis | null = null;
page.rtl = html.dir === 'rtl'; page.langue = html.lang;

const voy = document.querySelector<HTMLElement>('.voyage')!, monde = document.querySelector<HTMLElement>('.monde')!, tete = document.querySelector<HTMLElement>('.tete'), toile = document.getElementById('scene')!;
type Arret = { el: HTMLElement; de: number; a: number; ent: number; sor: number; e: number; s: number };
let depart = 0;
const arrets: Arret[] = [...voy.querySelectorAll<HTMLElement>('[data-de]')].map((el) => ({ el, de: +el.dataset.de!, a: +el.dataset.a!, ent: +(el.dataset.ent ?? 0.3), sor: +(el.dataset.sor ?? 0.3), e: -1, s: -1 }));
const borne = (x: number) => Math.min(1, Math.max(0, x)), doux = (x: number) => { x = borne(x); return x * x * (3 - 2 * x); };

// Dans le voyage, les repères (#fonctions, #maillage…) quittent leur section
// pour se poser à la bonne hauteur de la page.
function reperes() {
  voy.querySelectorAll<HTMLElement>('.repere').forEach((r) => voy.append(r));
}
function mode(n: Niveau) {
  niv = n; html.dataset.niveau = String(n);
  if (n === 0) monde.querySelectorAll<HTMLElement>('section[data-reperes]').forEach((s) => s.dataset.reperes!.split(' ').forEach((id) => { const r = document.getElementById(id); if (r) s.prepend(r); }));
}

// ── Mesures : une seule lecture de la mise en page, puis de l'arithmétique ──
function mesurer() {
  page.L = html.clientWidth; page.H = toile.clientHeight || innerHeight; page.U = (niv > 0 && monde.offsetHeight) || innerHeight; page.y = scrollY;
  depart = voy.getBoundingClientRect().top + scrollY;
  const mh = monde.getBoundingClientRect().top;
  zones.clear();
  // Les zones se mesurent à leur place posée, pas en cours d'arrivée.
  html.classList.add('mesure');
  document.querySelectorAll<HTMLElement>('[data-zone]').forEach((el) => { const b = el.getBoundingClientRect(); zones.set(el.dataset.zone!, { haut: niv > 0 ? b.top - mh : b.top + scrollY, gauche: b.left, largeur: b.width, hauteur: b.height, el, colle: niv > 0 }); });
  html.classList.remove('mesure');
}
let aMesurer = 0;
const remesurer = () => { clearTimeout(aMesurer); aMesurer = window.setTimeout(() => { mesurer(); scene?.nouvellePage(); defile(true); }, 120); };

let yVu = -1, enRoute = false, pasDt = 0.016;
function defile(force = false) {
  const y = scrollY; if (y === yVu && !force && !enRoute) return;
  page.y = y; yVu = y;
  if (niv === 0) { enRoute = false; page.v = -1; return; }
  // Une seule valeur pour les textes et la 3D. Au doigt, sans Lenis, c'est elle qu'on amortit.
  const brut = (y - depart) / page.U;
  page.v = fin || page.v < -0.5 || Math.abs(brut - page.v) > 3 ? brut : page.v + (brut - page.v) * (1 - Math.exp(-pasDt * 10)); if (Math.abs(brut - page.v) < 0.0005) page.v = brut; enRoute = page.v !== brut;
  const v = page.v; page.decal = Math.min(0, depart + voy.offsetHeight - page.U - y);
  for (const a of arrets) {
    const e = +(a.ent ? doux((v - a.de) / a.ent) : 1).toFixed(3), s = +(a.sor ? borne((v - a.a + a.sor) / a.sor) ** 1.6 : 0).toFixed(3);
    if (e !== a.e || s !== a.s) { a.e = e; a.s = s; a.el.style.setProperty('--e', String(e)); a.el.style.setProperty('--s', String(s)); a.el.dataset.etat = e < 0.5 ? 'avant' : s > 0.5 ? 'apres' : 'la'; }
  }
  const apres = page.decal < -page.U * 0.5, ton = apres ? 'nuit' : tonVoyage(v);
  page.ton = page.decal < -page.U ? 'cache' : ton;
  if (html.dataset.ton !== ton) html.dataset.ton = ton;
  html.style.setProperty('--accent-page', ACCENTS[Math.min(4, Math.max(0, Math.floor((v + 0.1 - T.lieux) / (debutLieu(1) - T.lieux))))]);
  // La barre lit ce qu'il y a sous elle : la suite de la page monte avant que le ton ne change.
  const tt = page.decal < -page.U + 40 ? 'nuit' : apres ? 'bleu' : ton === 'accent' ? 'encre' : ton; if (tete && tete.dataset.ton !== tt) tete.dataset.ton = tt;
  html.classList.toggle('apres', page.decal < -page.U + 80);
}
/** Au clavier : aller à l'arrêt qui contient l'élément visé. */
document.addEventListener('focusin', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-de]'); if (!a || niv === 0 || a.dataset.etat === 'la') return;
  if (!(e.target as Element).matches(':focus-visible')) return;
  const y = depart + Math.min(T.total, Math.max(0, +a.dataset.de! + +(a.dataset.ent ?? 0.3) + 0.12)) * page.U; monde.scrollTop = 0; if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
});
// Le navigateur peut faire défiler .monde lui-même pour montrer l'élément visé : jamais.
monde.addEventListener('scroll', () => { monde.scrollTop = monde.scrollLeft = 0; });

ecouter((f) => jouer(f.voix, f.force));

// ── Lancer la photo : au doigt, à la souris, d'une touche ou au clavier ──
let choreo: typeof import('./scene/choregraphie') | null = null;
const prises = [...document.querySelectorAll<HTMLButtonElement>('[data-action="lancer"]')];
let doigt = -1, x0 = 0, y0 = 0, xV = 0, yV = 0, tV = 0, glisse = false, joue = false;
const jeter = () => { if (!scene || !choreo || lancer.etat > 1) return; joue = true; choreo.partir(scene.photo()); };
prises.forEach((b) => {
  b.addEventListener('pointerdown', (e) => { if (!scene || lancer.etat > 0 || e.button > 0) return; doigt = e.pointerId; x0 = xV = e.clientX; y0 = yV = e.clientY; tV = e.timeStamp; glisse = false; lancer.etat = 1; lancer.dx = lancer.dy = lancer.vx = lancer.vy = 0; try { b.setPointerCapture(e.pointerId); } catch {} });
  b.addEventListener('pointermove', (e) => {
    if (e.pointerId !== doigt) return; const dt = Math.max(1, e.timeStamp - tV) / 1000; lancer.vx += ((e.clientX - xV) / dt - lancer.vx) * 0.4; lancer.vy += ((e.clientY - yV) / dt - lancer.vy) * 0.4; xV = e.clientX; yV = e.clientY; tV = e.timeStamp;
    lancer.dx = e.clientX - x0; lancer.dy = e.clientY - y0; if (Math.hypot(lancer.dx, lancer.dy) > 10) glisse = true;
  });
  const lacher = (e: PointerEvent) => { if (e.pointerId !== doigt) return; doigt = -1; if (lancer.etat !== 1) return; if (Math.hypot(lancer.dx, lancer.dy) > 34 || Math.hypot(lancer.vx, lancer.vy) > 260) jeter(); else lancer.etat = 0; };
  b.addEventListener('pointerup', lacher); b.addEventListener('pointercancel', lacher);
  // Une simple touche, Entrée ou Espace la lancent aussi.
  b.addEventListener('click', () => { if (!glisse) jeter(); glisse = false; });
  b.addEventListener('dragstart', (e) => e.preventDefault());
});
const dits = [...document.querySelectorAll<HTMLElement>('[data-dit-lancer]')];
let fois = 0, attente = 0;
function suivreGeste(dt: number) {
  if (!scene) return;
  // Les boutons suivent la photo, là où elle se trouve vraiment.
  const la = page.v < T.part[0] + 0.1 ? 0 : page.v > T.pose - 0.05 ? 1 : -1;
  if (la >= 0 && prises[la] && lancer.etat === 0) { const q = scene.photo(); const st = prises[la].style; st.width = `${Math.round(q.l + 24)}px`; st.height = `${Math.round(q.h + 24)}px`; st.transform = `translate3d(${Math.round(q.x)}px,${Math.round(q.y)}px,0) translate(-50%,-50%) rotate(${q.a.toFixed(3)}rad)`; }
  // Tant que personne n'a essayé, elle part une fois d'elle-même, puis attend.
  if (la === 0 && !joue && !document.hidden && lancer.etat === 0) { attente += dt; if (attente > (lancer.fois ? 7 : 2.4) && lancer.fois < 3) { attente = 0; choreo?.partir(scene.photo()); } }
  if (lancer.fois !== fois) { fois = lancer.fois; if (joue && la >= 0 && dits[la]) { dits[la].textContent = dits[la].dataset.texte!; setTimeout(() => { dits[la].textContent = ''; }, 2600); } }
}

// ── « Coupez le Wi‑Fi » ──
const bloc = document.querySelector<HTMLElement>('[data-wifi]')!, dit = bloc.querySelector<HTMLElement>('[data-dit-wifi]')!, mot = bloc.querySelector<HTMLElement>('[data-mot-wifi]')!;
let etatVu = -1;
function suivreWifi() {
  if (wifi.etat === etatVu) return; etatVu = wifi.etat; bloc.dataset.wifi = String(etatVu);
  mot.textContent = etatVu === 1 ? mot.dataset.retablir! : mot.dataset.couper!;
  dit.textContent = etatVu === 1 ? dit.dataset.coupe! : etatVu >= 2 ? dit.dataset.reprend! : '';
}

gsap.ticker.lagSmoothing(0);
let avant = performance.now();
gsap.ticker.add((t) => {
  const m = performance.now(), dt = Math.min(0.25, (m - avant) / 1000); avant = m;
  lenis?.raf(t * 1000); pasDt = dt;
  defile(); curseur(dt); scene?.image(Math.min(dt, 0.1)); suivreGeste(Math.min(dt, 0.1)); suivreWifi();
});

// ── Le pointeur : l'inclinaison, les ondes, l'anneau ──
const vis = { x: 0, y: 0 }, anneau = { x: -100, y: -100 }, cx = { x: -100, y: -100 }, cur = document.getElementById('curseur')!;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { vis.x = (e.clientX / innerWidth) * 2 - 1; vis.y = (e.clientY / innerHeight) * 2 - 1; } anneau.x = e.clientX; anneau.y = e.clientY;
  if (e.pointerType === 'mouse' || Math.abs(e.movementX) > Math.abs(e.movementY)) scene?.toucher(e.clientX, e.clientY);
  cur.dataset.lien = String(!!(e.target as Element).closest?.('a,button,summary'));
}, { passive: true });
addEventListener('pointerdown', (e) => { scene?.toucher(e.clientX, e.clientY, true); }, { passive: true });
if (!fin && niv > 0 && !('requestPermission' in (window.DeviceOrientationEvent ?? {}))) addEventListener('deviceorientation', (e) => {
  if (e.gamma === null || e.beta === null) return; vis.x = Math.max(-1, Math.min(1, e.gamma / 28)); vis.y = Math.max(-1, Math.min(1, (e.beta - 48) / 34));
}, { passive: true });
function curseur(dt: number) {
  const k = 1 - Math.exp(-dt * 5); page.px += (vis.x - page.px) * k; page.py += (vis.y - page.py) * k;
  if (!fin || niv === 0) return;
  const j = 1 - Math.exp(-dt * 16), dx = anneau.x - cx.x, dy = anneau.y - cx.y; if (Math.abs(dx) + Math.abs(dy) < 0.1) return;
  cx.x += dx * j; cx.y += dy * j; cur.style.transform = `translate3d(${cx.x}px,${cx.y}px,0)`;
}

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-action]'); if (!b) return;
  const a = b.dataset.action;
  if (a === 'son') { reglerSon(!sonActif()); etatBoutons(); }
  if (a === 'mouvement') { try { localStorage.setItem('droplet-mouvement', calme() ? 'oui' : 'non'); } catch {} location.reload(); }
  if (a === 'wifi') { if (wifi.etat === 1) choreo?.retablirWifi(); else choreo?.couperWifi(); }
  if (a === 'passer') {
    frapper({ voix: 'part', force: 1 });
    const d = { title: document.title, url: location.origin + location.pathname };
    if (navigator.share) navigator.share(d).catch(() => {}); else void navigator.clipboard?.writeText(d.url).then(() => {
      const z = b.querySelector<HTMLElement>('[data-dit]')!; if (z.dataset.tenu) return; const t = z.textContent; z.dataset.tenu = '1'; z.textContent = b.dataset.fait!; setTimeout(() => { z.textContent = t; delete z.dataset.tenu; }, 1800);
    });
  }
});
function etatBoutons() {
  document.querySelectorAll('[data-action="son"]').forEach((b) => b.setAttribute('aria-pressed', String(sonActif())));
  document.querySelectorAll('[data-action="mouvement"]').forEach((b) => b.setAttribute('aria-pressed', String(!calme())));
}

// ── Au départ ──
mode(niv); if (niv > 0) reperes();
mesurer(); etatBoutons(); defile(true);
if (niv > 0 && fin) lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, autoRaf: false, anchors: true });
new ResizeObserver(remesurer).observe(document.body); addEventListener('resize', remesurer);
void document.fonts?.ready.then(remesurer);
if (location.hash.length > 1) { const r = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (r) requestAnimationFrame(() => r.scrollIntoView()); }

// La 3D vient après le premier affichage, jamais avant.
function renoncer() { scene = null; mode(0); html.classList.remove('toile', 'titre-onde', 'photo-prete'); html.dataset.ton = 'jour'; if (tete) tete.dataset.ton = 'jour'; lenis?.destroy(); lenis = null; remesurer(); }
async function demarrer() {
  if (niv === 0) return;
  try {
    await document.fonts?.ready;
    const [m, c] = await Promise.all([import('./scene/stage'), import('./scene/choregraphie')]);
    scene = await m.creerScene(renoncer); choreo = c; (window as unknown as { __scene: unknown }).__scene = scene;
    html.classList.add('toile'); scene.nouvellePage();
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('photo-prete')));
  } catch (e) { console.warn('3D indisponible', e); renoncer(); }
}
const oisif = (window as Window & { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
if (document.readyState === 'complete') oisif(() => void demarrer()); else addEventListener('load', () => oisif(() => void demarrer()));
