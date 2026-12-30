// Qui est en scène, où, et comment, à chaque instant du voyage.
// La règle : la photo ne quitte jamais l'écran, du titre au téléchargement.
// Toutes les places sont en hauteurs d'écran, le centre de l'écran est (0, 0).
import type { Matrix4 } from 'three';
import { frapper, lancer, page, wifi, zones, type Voix, type Zone } from '../bus';
import { borne, cles, doux, entre as t, lire, mix, vue, type Vue } from './vue';
import { matrice, NTEL, obj, voler, type Libre, type Obj } from './plateau';
import type { Scene3D } from './stage';
import { ACCENTS, debutLieu, T } from '../../../accueil/trajet';

const haut = (z: Zone) => (z.colle ? z.haut + page.decal : z.haut - page.y);
const D = 1.3;
const lib = (l: Partial<Libre>): Libre => ({ x: 0, y: 0, z: 0, h: 0.5, rx: 0, ry: 0, rz: 0, ...l });
const plan = (v: Partial<Vue> & { zoom?: number; cx?: number; cy?: number }): Vue => { const { zoom = 1, cx = 0.5, cy = 0.5, ...r } = v; return vue({ x: page.L * cx, y: page.H * cy, s: page.H * zoom, d: D / zoom, ...r }); };
const objs = (v: number, e: [number, Partial<Obj>][]): Obj => lire(v, e.map(([a, o]) => [a, obj(o)] as [number, Obj]));
const libs = (v: number, e: [number, Libre][]): Libre => lire(v, e);

/** L'espace laissé entre le titre et le texte d'un lieu (en hauteur : écran de téléphone). */
function entreDeux(nom: string, texte: string) {
  const a = zones.get(nom), b = zones.get(texte), H = page.H;
  const h = a ? (haut(a) + a.hauteur) / H + 0.014 : 0.24, q = (b ? haut(b) / H : 0.7) - 0.02;
  return { y: 0.5 - (h + q) / 2, h: Math.max(0.16, q - h) };
}
/** Une onde quand on passe un moment du voyage, une seule fois, et seulement en avançant. */
let vAvant = 0;
const passe = (v: number, a: number) => vAvant < a && v >= a && v - vAvant < 0.6;
let jAvant = -1; let coup = 0; /* le recul du téléphone qui attrape */ let depart: Matrix4 | null = null, coupe = -1, repos = 0;

export function mettreEnScene(s: Scene3D, dt: number) {
  const pa = s.papier, pl = s.plateau, v = page.v, L = page.L, H = page.H, W = L / H, p = L < H * 0.85, M = page.rtl ? -1 : 1, now = performance.now() / 1000;
  Object.assign(pa.salle, { avant: null, apres: null, front: 1, defaire: 0 }); Object.assign(pa, { titreActif: '', zoom: 1, monte: 0, alpha: 1, lettres: 0, decalage: 0, sols: [], murs: [], pan: 0, zoneCalme: '' });
  if (v < -0.5) { pl.cible = null; return; }
  const d = [0, 1, 2, 3].map(debutLieu), F = T.fin, ec = pl.etats;
  const g = [0, 1, 2, 3].map((i) => entreDeux(`nom-${i}`, `texte-${i}`)), gf = entreDeux('finale-nom', 'finale-texte');
  const geste = v < T.part[0] + 0.1 || v > T.pose - 0.05;

  // ── Les appareils ──
  const xR = p ? 0 : W * 0.235;
  // 1. L'ouverture : la photo d'un côté, le téléphone qui l'attend de l'autre.
  const hz = zones.get('heros-cadre'), hc = hz ? { x: (hz.gauche + hz.largeur / 2 - L / 2) / H, y: 0.5 - (haut(hz) + hz.hauteur / 2) / H, h: hz.hauteur / H, l: hz.largeur / H } : { x: 0, y: 0, h: 0.6, l: 1 };
  const X = page.rtl ? -hc.x : hc.x;
  const teteTel: Partial<Obj> = { x: X + hc.l * 0.285, y: hc.y - hc.h * (p ? 0.04 : 0.09), z: -0.08, t: hc.h * (p ? 0.88 : 0.80), ry: -24, rz: 7 };
  const main: Libre = lib({ x: X - hc.l * (p ? 0.20 : 0.235), y: hc.y - hc.h * (p ? 0.10 : 0.02), z: 0.06, h: hc.h * (p ? 0.70 : 0.78), ry: 16, rz: -9 });
  const A: Partial<Obj> = p ? { x: -0.10, y: -0.10, z: 0.05, t: 0.36, ry: 12 } : { x: -0.46, y: -0.06, z: 0, t: 0.52, ry: 16 };
  const P: Partial<Obj> = p ? { x: 0.05, y: -0.055, z: -0.62, t: 0.52, ry: -14 } : { x: 0.46, y: -0.27, z: -0.22, t: 0.78, ry: -16 };
  // Le téléphone qui attrape recule un peu, puis revient.
  coup *= Math.exp(-dt * 6);
  const r0 = p ? { x: 0, y: g[0].y - g[0].h * 0.02, t: g[0].h * 0.94 } : { x: xR + 0.02, y: -0.03, t: 0.80 };
  const h1 = p ? { x: 0, y: g[1].y + g[1].h * 0.03, t: g[1].h * 0.66 } : { x: W * 0.23, y: 0.015, t: 0.52 };
  const e2 = p ? { x: 0.165, y: g[2].y, t: g[2].h * 0.72 } : { x: 0.30, y: -0.04, t: 0.50 };
  const finTel: Partial<Obj> = p ? { x: W * 0.235, y: gf.y, z: -0.08, t: gf.h * 0.94, ry: -22, rz: 7 } : { x: W * 0.205, y: -0.115, z: -0.08, t: 0.60, ry: -22, rz: 8 };
  const finMain = p ? lib({ x: -W * 0.17, y: gf.y, z: 0.05, h: gf.h * 0.80, ry: 14, rz: -9 }) : lib({ x: -W * 0.02, y: -0.125, z: 0.06, h: 0.50, ry: 14, rz: -9 });
  const o3 = p ? { x: -0.015, y: g[3].y - g[3].h * 0.20, t: Math.min(W * 0.80, g[3].h * 1.25) } : { x: W * 0.17, y: -0.28, t: 0.64 };
  let t0: Obj;
  if (v < 1.15) t0 = objs(v, [[T.part[0], teteTel], [1.0, { ...teteTel, x: (teteTel.x ?? 0) + W * 0.55, y: (teteTel.y ?? 0) - 0.25, rz: 26 }]]);
  else if (v < T.coupe) t0 = obj({});
  else if (v < 5.3) t0 = obj(A);
  else t0 = objs(v, [
    [5.35, { x: r0.x + 0.03, y: -1.05, t: r0.t, ry: -50, rz: 12 }], [d[0] + 0.1, { ...r0, ry: -15, rz: 3 }], [d[0] + 0.86, { ...r0, ry: 5, rz: -2 }],
    // Le même téléphone devient l'hôte : il se tourne vers la salle.
    [d[1] + 0.02, { ...h1, z: -0.05, ry: 0 }], [d[1] + 0.84, { ...h1, z: -0.03, ry: p ? 0 : -6 }],
    [d[2] + 0.05, { x: xR - e2.x, y: e2.y + 0.03, z: -0.26, t: e2.t, ry: 30, rz: 4 }], [d[2] + 0.84, { x: xR - e2.x, y: e2.y + 0.03, z: -0.24, t: e2.t, ry: 24, rz: 3 }],
    [d[3] + 0.06, p ? { x: W * 0.33, y: g[3].y - g[3].h * 0.11, z: 0.12, t: g[3].h * 0.56, ry: -20, rz: 3 } : { x: W * 0.355, y: -0.24, z: 0.12, t: 0.42, ry: -24, rz: 3 }],
    [d[3] + 0.88, p ? { x: W * 0.33, y: g[3].y - g[3].h * 0.11, z: 0.14, t: g[3].h * 0.56, ry: -12, rz: 2 } : { x: W * 0.355, y: -0.24, z: 0.14, t: 0.42, ry: -14, rz: 2 }],
    [F + 0.25, finTel],
  ]);
  if (geste) { t0.x += coup * 0.05; t0.rz += coup * 7; t0.ry -= coup * 10; }
  ec.tels[0] = t0;
  // Group Drop : cinq autres téléphones, chacun à sa place dans la salle.
  const salle = p
    ? [{ x: -0.165, y: 0.17, s: 0.40 }, { x: 0.165, y: 0.20, s: 0.40 }, { x: -0.175, y: -0.215, s: 0.42 }, { x: 0.175, y: -0.20, s: 0.42 }, { x: 9, y: 0, s: 0 }].map((q) => ({ x: q.x, y: g[1].y + q.y * g[1].h, t: q.s * g[1].h, z: q.y > 0 ? -0.2 : 0.02 }))
    : [{ x: W * 0.045, y: -0.19, z: 0.10, t: 0.34 }, { x: W * 0.385, y: -0.20, z: 0.10, t: 0.34 }, { x: W * 0.085, y: 0.21, z: -0.28, t: 0.30 }, { x: W * 0.395, y: 0.20, z: -0.28, t: 0.30 }, { x: W * 0.23, y: -0.36, z: 0.24, t: 0.26 }];
  salle.forEach((q, i) => {
    const k = i * 0.035, ry = -q.x * M * 0 - (q.x - (p ? 0 : W * 0.23)) * 60, sortie: [number, Partial<Obj>] = [d[2] - 0.02 + k * 0.5, { ...q, y: q.y - 1.1, ry: ry + 50, rz: 14 }];
    ec.tels[i + 1] = v < d[1] - 0.4 || v > d[2] + 0.9 && i || v > d[3] + 0.2 || q.t === 0 ? obj({}) : objs(v, [[d[1] - 0.36 + k, { ...q, y: q.y - 0.9, ry: ry - 60, rz: -14 }], [d[1] + 0.12 + k, { ...q, ry }], [d[1] + 0.86, { ...q, ry: ry * 0.6 }],
      // Le deuxième reste : c'est lui qui recevra, dans « Chiffré ».
      ...(i === 1 ? [[d[2] + 0.05, { x: xR + e2.x, y: e2.y - 0.03, z: -0.26, t: e2.t, ry: -30, rz: -4 }], [d[2] + 0.84, { x: xR + e2.x, y: e2.y - 0.03, z: -0.24, t: e2.t, ry: -24, rz: -3 }], [d[3] + 0.02, { x: xR + e2.x + W * 0.6, y: e2.y, z: 0, t: e2.t, ry: 30, rz: 10 }]] : [sortie]) as [number, Partial<Obj>][]]);
  });
  // L'ordinateur : il s'ouvre dans la nuit, puis revient avec les autres plateformes.
  ec.ordis[0] = v < T.coupe || (v > d[0] + 0.1 && v < d[3] - 0.45) || v > F + 0.4 ? obj({})
    : v < d[0] + 0.1 ? { ...objs(v, [[5.42, P], [d[0] + 0.05, { ...P, x: (P.x ?? 0) + (p ? 0.05 : 0.1), y: (P.y ?? 0) - 1.2, rx: 30 }]]), ouvert: doux(t(v, 3.0, 3.42)) }
    : { ...objs(v, [[d[3] - 0.34, { ...o3, y: -1.15, ry: 40 }], [d[3] + 0.08, { ...o3, ry: 12 }], [d[3] + 0.9, { ...o3, ry: 4 }], [F + 0.3, { ...o3, y: -1.2, rx: 26, ry: -20 }]]), ouvert: Math.min(doux(t(v, d[3] - 0.2, d[3] + 0.1)), 1 - doux(t(v, F - 0.2, F + 0.1))) };
  const o4 = p ? { x: -W * 0.13, y: g[3].y + g[3].h * 0.02, z: -0.42, t: o3.t * 0.95 } : { x: W * 0.10, y: 0.0, z: -0.66, t: 0.62 };
  ec.ordis[1] = v < d[3] - 0.45 || v > F + 0.4 ? obj({}) : { ...objs(v, [[d[3] - 0.24, { ...o4, y: -1.25, ry: -30 }], [d[3] + 0.16, { ...o4, ry: 22 }], [d[3] + 0.9, { ...o4, ry: 16 }], [F + 0.22, { ...o4, y: -1.3, ry: 40 }]]), ouvert: Math.min(doux(t(v, d[3] - 0.1, d[3] + 0.18)), 1 - doux(t(v, F - 0.2, F + 0.1))) };

  // ── Les écrans ──
  const l = page.langue, e = (n: string) => `ecrans/${n}-${l}`, T0 = pl.tels[0];
  const recu = lancer.etat === 3 ? borne(lancer.t / 0.45) : lancer.etat === 4 ? 1 - borne(lancer.t * 2.2) : 0;
  if (v < 5.3) { T0.ecrans(e('accueil'), e('arrivee')); t0.fondu = v < 1.5 ? recu : 0; }
  else if (v < d[1] - 0.2) { T0.ecrans(e('offre'), e('arrivee')); t0.fondu = t(v, d[0] + 0.42, d[0] + 0.56); }
  else if (v < d[2] - 0.15) { T0.ecrans(e('arrivee'), e('hote')); t0.fondu = t(v, d[1] - 0.2, d[1] - 0.02); }
  else { T0.ecrans(e('accueil'), e('arrivee')); t0.fondu = v > T.pose - 0.1 ? recu : 0; }
  for (let i = 1; i < NTEL; i++) pl.tels[i].ecrans(e('accueil'), e('arrivee'));
  pl.ordis[0].ecrans(e('ordi'), e('ordi2')); pl.ordis[1].ecrans(e('ordi'));

  // ── La caméra : elle colle, elle recule, elle tourne, jamais deux fois de la même façon ──
  const plein = (1.17 + 0.09 * t(v, T.plein[0], T.coupe)) * Math.max(1, W / 0.8);
  const hA = 0.52 * (0.1506 / 0.163) * (A.t ?? 0.5), zA = plein / hA, cA = plan({ zoom: zA, az: A.ry, tx: A.x, ty: A.y, tz: (A.z ?? 0) + 0.02 });
  let cam: Vue;
  if (v < T.coupe) cam = cles(v, [[T.part[0], plan({})], [0.8, plan({ az: -9, roul: -4, zoom: 1.04 })], [T.plein[0], plan({})]]);
  else if (v < d[0] - 0.3) cam = cles(v, [
    [T.coupe, cA], [2.16, { ...cA, s: cA.s * 0.7, d: cA.d / 0.7, roul: 3 }],
    [2.62, plan(p ? { zoom: 1.32, cy: 0.52, az: 20, el: 4, tx: A.x, ty: A.y, tz: A.z } : { zoom: 1.28, cx: 0.66, cy: 0.53, az: 26, el: 5, tx: A.x, ty: A.y })],
    [3.12, plan(p ? { zoom: 1.22, cy: 0.52, az: 8, el: 8, tx: A.x, ty: A.y, tz: A.z } : { zoom: 1.16, cx: 0.62, cy: 0.54, az: 14, el: 6, tx: A.x, ty: A.y })],
    [3.72, plan(p ? { zoom: 0.77, cy: H < 720 ? 0.495 : 0.54, az: -7, el: 11, tx: -0.02, ty: -0.06, tz: -0.2 } : { zoom: 0.96, cy: 0.56, az: -6, el: 8 })],
    [4.5, plan(p ? { zoom: 0.78, cy: H < 720 ? 0.495 : 0.54, az: 9, el: 9, tx: 0.0, ty: -0.03, tz: -0.3 } : { zoom: 1.0, cy: 0.56, az: 8, el: 6, tx: 0.06 })],
    [5.08, plan(p ? { zoom: 1.6, cy: 0.5, az: -16, el: 5, tx: P.x, ty: (P.y ?? 0) + 0.15, tz: P.z } : { zoom: 1.28, cx: 0.66, cy: 0.52, az: -24, el: 4, tx: P.x, ty: (P.y ?? 0) + 0.24, tz: P.z })],
    [5.42, plan(p ? { zoom: 1.75, cy: 0.5, az: -10, el: 3, tx: P.x, ty: (P.y ?? 0) + 0.15, tz: P.z } : { zoom: 1.4, cx: 0.64, cy: 0.52, az: -14, el: 3, tx: P.x, ty: (P.y ?? 0) + 0.24, tz: P.z })],
    [d[0] - 0.08, plan({ az: 6, roul: 2 })],
  ]);
  else cam = cles(v, [
    [d[0] - 0.3, cles(d[0] - 0.3, [[5.42, plan(p ? { zoom: 1.75, cy: 0.5, az: -10, el: 3, tx: P.x, ty: (P.y ?? 0) + 0.15, tz: P.z } : { zoom: 1.4, cx: 0.64, cy: 0.52, az: -14, el: 3, tx: P.x, ty: (P.y ?? 0) + 0.24, tz: P.z })], [d[0] - 0.08, plan({ az: 6, roul: 2 })]])],
    [d[0] - 0.08, plan({ az: 6, roul: 2 })], [d[0] + 0.15, plan({ az: 2 })], [d[0] + 0.8, plan({ az: -5, zoom: 1.03 })],
    [d[1] - 0.22, plan({ az: -13, el: 5, roul: -3, zoom: 0.9 })], [d[1] + 0.2, plan({ az: 0, el: 4 })], [d[1] + 0.85, plan({ az: 7, el: 6, zoom: 1.02 })],
    [d[2] - 0.2, plan({ az: 16, el: 2, roul: 4, zoom: 1.12 })], [d[2] + 0.15, plan({ az: -3 })], [d[2] + 0.85, plan({ az: 4, zoom: 1.03 })],
    [d[3] - 0.22, plan({ az: -10, el: 9, roul: -4, zoom: 0.88 })], [d[3] + 0.18, plan({ az: 3, el: 3 })], [d[3] + 0.88, plan({ az: -4, el: 5, zoom: 1.02 })],
    [F + 0.02, plan({ az: -16, el: 0, roul: -6, zoom: 1.1 })], [T.pose, plan({})],
  ]);
  if (page.rtl) { cam = { ...cam, x: L - cam.x, az: -cam.az, tx: -cam.tx, roul: -cam.roul }; for (const q of [ec.tels, ec.ordis]) q.forEach((o, i) => { q[i] = { ...o, x: -o.x, ry: -o.ry, rz: -o.rz }; }); }
  const cote = v < T.coupe ? 0 : 1; if (cote !== coupe) { pl.couper(); coupe = cote; }
  pl.cible = cam; pl.viser(dt); pl.placer();

  // ── La photo : d'une place à l'autre ──
  const mat = (q: Libre) => matrice(page.rtl ? { ...q, x: -q.x, ry: -q.ry, rz: -q.rz } : q);
  const surTel = (i: number, sort = 0) => pl.tels[i].place(0, -0.19, 0.346, sort), surOrdi = () => pl.ordis[0].place(0.235 * 1, 0, 0.74);
  const arc = (x: number, y: number, z: number): [number, number, number] => [x * M, y, z];
  const c = pl.carte; c.u.uSens.value = M; c.u.uChif.value = 0; c.u.uVoile.value = v < T.coupe ? doux(t(v, 0.95, 1.2)) : 1 - doux(t(v, T.coupe, 2.25)); c.u.uGel.value = 0;
  // Le geste : la main du visiteur, et tout ce qui s'ensuit.
  const enMain = (base: Libre): Matrix4 => {
    const flotte = { ...base, y: base.y + Math.sin(now * 0.9) * 0.008, rz: base.rz + Math.sin(now * 0.7) * 1.4, ry: base.ry + Math.sin(now * 0.5) * 4 };
    // Au repos, elle fait mine de partir : on comprend qu'elle se lance.
    if (lancer.etat === 0) { repos += dt; const k = repos % 3.4, elan = k < 0.35 ? -Math.sin((k / 0.35) * Math.PI) * 0.25 : k < 1.1 ? Math.sin(((k - 0.35) / 0.75) * Math.PI) * (1 - (k - 0.35) / 0.75) * 1.3 : 0; if (repos > 1.4) { flotte.x += elan * 0.045; flotte.rz -= elan * 9; flotte.ry -= elan * 14; } return mat(flotte); }
    repos = 0;
    if (lancer.etat === 1) { const m = mat({ ...flotte, x: base.x + (lancer.dx / H) * M, y: base.y - lancer.dy / H, z: base.z + 0.08, rz: base.rz - borne(lancer.vx / 60, -22, 22) * M, ry: base.ry + borne(lancer.vx / 40, -30, 30) * M }); depart = m; return m; }
    if (lancer.etat === 2) { if (!depart) depart = mat(flotte); const k = borne(lancer.t / 0.72), q = 1 - (1 - k) ** 2 * (1 - k * 0.4), b = surTel(0); return voler(depart, b, borne(q), arc(0, p ? 0.10 : 0.13, 0.12), [0, M, 0]); }
    depart = null;
    if (lancer.etat === 3) return surTel(0);
    return voler(surTel(0), mat(flotte), doux(lancer.t), arc(0, 0.10, 0.16), [0, -M, 0]);
  };
  if (lancer.etat >= 2) {
    lancer.t += lancer.etat === 4 ? dt / 0.95 : dt;
    if (lancer.etat === 2 && lancer.t >= 0.72) { lancer.etat = 3; lancer.t = 0; coup = 1; lancer.fois++; const q = pl.cadreTel(0); frapper({ voix: 'pose', force: 1, x: q.x, y: q.y }); }
    else if (lancer.etat === 3 && lancer.t > 1.9) { lancer.etat = 4; lancer.t = 0; }
    else if (lancer.etat === 4 && lancer.t >= 1) { lancer.etat = 0; lancer.t = 0; }
    if (!geste) { lancer.etat = 0; lancer.t = 0; depart = null; }
  }
  const onde = (voix: Voix, force: number, q: { x: number; y: number }) => frapper({ voix, force, x: q.x, y: q.y });

  // Couper le Wi‑Fi : les blocs s'arrêtent là où ils sont, puis repartent de là.
  if (wifi.etat && (v < T.wifi[0] - 0.35 || v > T.wifi[1] + 0.25)) { wifi.etat = 0; }
  if (wifi.etat === 2) { wifi.p += dt / 2.6; if (wifi.p >= 1) { wifi.p = 1; wifi.etat = 3; onde('pose', 1, pl.cadre(surOrdi())); } }
  wifi.t += dt; wifi.noir += ((wifi.etat === 1 ? 1 : 0) - wifi.noir) * (1 - Math.exp(-dt * (wifi.etat === 1 ? 14 : 2.6)));
  const flot = T.direct[0] + 0.04, pv = t(v, flot, T.direct[1] - 0.1), pBloc = wifi.etat ? wifi.p : pv;

  const chezA = () => pl.tels[0].place(0, 0, 0.52), tenue = () => mat(lib(p ? { x: (A.x ?? 0) + 0.02, y: (A.y ?? 0) + 0.02, z: 0.2, h: 0.23, ry: 4, rz: -5 } : { x: (A.x ?? 0) + 0.07, y: (A.y ?? 0) + 0.04, z: 0.2, h: 0.35, ry: 2, rz: -6 }));
  const survol = () => mat(lib(p ? { x: -0.055, y: r0.y + r0.t * 0.16 + Math.sin(now) * 0.006, z: 0.16, h: r0.t * 0.46, ry: 16, rz: -9 } : { x: r0.x - 0.20, y: 0.13 + Math.sin(now) * 0.008, z: 0.16, h: 0.42, ry: 20, rz: -9 }));
  const devant = () => mat(lib({ x: h1.x, y: h1.y + h1.t * 0.0, z: p ? 0.12 : 0.18, h: h1.t * 0.62, rz: -4 }));
  const surHote = () => pl.tels[0].place(0, -0.27, 0.27, 0.004);
  const geante = () => mat(lib(p ? { x: 0, y: g[2].y, z: 0.05, h: Math.min(g[2].h * 0.98, W * 0.98), ry: -5 + Math.sin(now * 0.4) * 5, rz: 2 } : { x: xR + 0.015, y: -0.03, z: 0.05, h: 0.68, ry: -8 + Math.sin(now * 0.4) * 5, rz: 3 }));
  const finale = p ? finMain : finMain;
  if (v < T.part[1]) {
    const a = enMain(main), b = mat(lib({ h: plein })), k = doux(t(v, T.part[0], T.part[1]));
    c.poser(k > 0 ? voler(a, b, k, arc(-0.05, 0.05, 0.30), [0, M, 0], borne(k / 0.5)) : a);
  } else if (v < T.coupe) c.poser(mat(lib({ h: plein })));
  else if (v < flot) { const k = doux(t(v, 2.5, 2.95)); c.poser(k > 0 ? voler(chezA(), tenue(), k, arc(0, 0.02, 0.05)) : chezA()); }
  else if (v < 5.25) { c.verser(tenue(), surOrdi(), pBloc, 1.9, p ? 0.13 : 0.24, arc(0, p ? 0.12 : 0.20, 0.05)); c.u.uGel.value = wifi.noir; }
  else if (v < d[0] + 0.4) { const k = doux(t(v, 5.3, d[0] + 0.02)); c.poser(k > 0 ? voler(surOrdi(), survol(), k, arc(-0.08, 0.10, 0.25), [0, -M, 0]) : surOrdi()); }
  else if (v < d[1] - 0.42) c.poser(voler(survol(), surTel(0), doux(t(v, d[0] + 0.42, d[0] + 0.66)), arc(-0.05, 0.10, 0.12)));
  else if (v < d[1] + 0.05) c.poser(voler(surTel(0), devant(), doux(t(v, d[1] - 0.36, d[1] + 0.02)), arc(0, 0.05, 0.10), [0, M, 0]));
  else if (v < d[2] - 0.45) c.poser(voler(devant(), surHote(), doux(t(v, d[1] + 0.08, d[1] + 0.34)), arc(0, 0, 0)));
  else if (v < d[2] + 0.1) c.poser(voler(surHote(), geante(), doux(t(v, d[2] - 0.42, d[2] + 0.06)), arc(0.05, 0.05, 0.15), [0, M, 0]));
  else if (v < d[3] - 0.36) { c.poser(geante()); }
  else if (v < d[3] + 0.3) c.verser(geante(), surOrdi(), t(v, d[3] - 0.36, d[3] + 0.16), 0.7, 0.3, arc(0.05, 0.10, 0.18));
  else if (v < F - 0.3) c.poser(surOrdi());
  else { const a = surOrdi(), b = enMain(finale), k = doux(t(v, F - 0.28, F + 0.34)); c.poser(k < 1 ? voler(a, b, k, arc(0, 0.16, 0.35), [0, M, M * 0]) : b); }
  if (v > d[2] - 0.1 && v < d[3] - 0.2) c.u.uChif.value = doux(t(v, d[2] - 0.14, d[2] + 0.2)) * (1 - doux(t(v, d[3] - 0.42, d[3] - 0.22)));

  // Group Drop : une copie pour chacun, l'une après l'autre.
  pl.copies.forEach((q, i) => {
    q.m.visible = false; const w = salle[i]; if (!w.t || v < d[1] + 0.06 || v > d[2] + 0.2) return;
    const a = d[1] + 0.09 + i * 0.045, k = t(v, a, a + 0.34); if (k <= 0) return;
    q.u.uSens.value = i % 2 ? M : -M; q.verser(voler(devant(), surHote(), doux(t(v, d[1] + 0.08, d[1] + 0.34)), [0, 0, 0]), surTel(i + 1), k, 0.8, 0.16, arc(0, 0.06, 0.12)); ec.tels[i + 1].fondu = t(k, 0.7, 1);
    if (passe(v, a + 0.33)) onde('bloc', 0.4, pl.cadreTel(i + 1));
  });
  // L'écran « reçu » suit l'arrivée des blocs.
  pl.ordis[0].ecran.uniforms.uFondu.value = v < d[1] ? t(pBloc, 0.86, 1) : t(v, d[3] + 0.02, d[3] + 0.18);
  for (let i = 1; i < NTEL; i++) pl.tels[i].ecran.uniforms.uFondu.value = v < d[2] - 0.05 ? t(v, d[1] + 0.09 + (i - 1) * 0.045 + 0.24, d[1] + 0.09 + (i - 1) * 0.045 + 0.36) : 1;
  if (passe(v, T.direct[1] - 0.14) && !wifi.etat) onde('pose', 0.9, pl.cadre(surOrdi()));
  if (passe(v, d[0] + 0.65)) onde('pose', 0.8, pl.cadreTel(0));
  if (passe(v, F + 0.32)) onde('pose', 1, pl.cadre());

  // Le chemin en pointillés, tant que la photo attend d'être lancée.
  const attend = (lancer.etat < 2 && (v < T.part[0] || v > T.pose - 0.05)) ? 1 : 0, bm = v < 2 ? main : finale, bt = v < 2 ? teteTel : finTel;
  pl.chemin({ x: bm.x * M, y: bm.y + bm.h * 0.34, z: bm.z - 0.02 }, { x: (bt.x ?? 0) * M, y: (bt.y ?? 0) + (bt.t ?? 0) * 0.40, z: (bt.z ?? 0) + 0.04 }, 0.085, attend, v < 2 ? '#0a6cff' : '#ffffff');

  // ── Le papier : le titre du moment, l'onde, la lumière du lieu ──
  const i = Math.min(3, Math.max(0, Math.floor((v + 0.34 - d[0]) / (d[1] - d[0])))), dp = v - d[i], enNom = v > d[0] - 0.34 && v < F - 0.34, fin = v >= F - 0.34;
  pa.titreActif = v < 1.2 ? 'heros' : enNom ? `f${i}` : fin ? 'fin' : '';
  const dive = t(v, T.part[0], 1.1), sort = i < 3 ? t(dp, 0.84, 1.02) : 0, fi = t(v, F - 0.34, F + 0.16);
  pa.zoom = v < 2 ? 1 + dive * dive * 0.9 : enNom ? mix(0.45, 1, doux(t(dp, -0.32, 0.08))) * (1 + 0.03 * t(dp, 0.15, 0.9) + (p ? 0.05 : 0.45) * sort ** 2) : fin ? mix(0.55, 1, doux(fi)) : 1;
  pa.alpha = v < 2 ? 1 - t(v, 0.85, 1.05) : enNom ? t(dp, -0.31, -0.17) * (1 - (i < 3 ? t(dp, 0.88, 1.0) : t(dp, 0.93, 1.01))) : fin ? t(fi, 0, 0.3) : 0;
  pa.epais = v < 1.4 ? Math.max(40, Math.min(L, H) * 0.09) : fin ? 50 : enNom ? 26 : 20; pa.flaque = 1;
  pa.zoneCalme = v < 0.7 ? 'heros-texte' : enNom ? `texte-${i}` : fin ? 'finale-texte' : '';
  // La nuit : la lumière suit les blocs ; quand le Wi‑Fi tombe, tout s'éteint d'un coup.
  const cadre = pl.cadre(c.u.uP.value > 0 && c.u.uP.value < 1 ? voler(c.u.uA.value, c.u.uB.value, borne(c.u.uP.value), [0, 0.1, 0]) : (c.u.uP.value >= 1 ? c.u.uB.value : c.u.uA.value));
  pa.nuitVif = v < 2.2 || wifi.etat > 0; pa.nuit = v < T.part[1] ? 0 : mix(1, 0.16, wifi.noir);
  pa.lampe = { x: borne(cadre.x / L, -0.1, 1.1), y: borne(cadre.y / H, 0.1, 0.9) };
  pa.pan = Math.sin((cam.az * Math.PI) / 180) * 1.6 - page.px * 0.05;
  // Les salles : l'onde part de l'endroit où la photo se trouve, et repeint tout.
  const j = Math.min(4, Math.max(0, Math.floor((v + 0.42 - d[0]) / (d[1] - d[0])))), dJ = j < 4 ? d[j] : F, sa = pa.salle;
  if (v > d[0] - 0.42) { sa.apres = ACCENTS[j]; sa.avant = j ? ACCENTS[j - 1] : null; sa.front = doux(t(v, dJ - 0.40, dJ + 0.04)); if (sa.front <= 0.02 || sa.front >= 1 || jAvant !== j) { jAvant = j; sa.x = borne(cadre.x, L * 0.05, L * 0.95); sa.y = borne(cadre.y, H * 0.1, H * 0.9); } }
  pa.sols = v > T.coupe ? pl.sols().slice(-7) : [];
  pa.decalage = v > 2 ? -page.px * Math.min(16, L * 0.011) : 0;
  if (v < 1.05) { const q = pl.cadre(), w = pl.cadreTel(0), f = 1 - t(v, 0.35, 0.95), ec2 = H * 0.035; pa.murs = [{ x: w.x + ec2 * 0.7, y: w.y + ec2, l: w.l * 0.94, h: w.h * 0.95, a: w.a, flou: H * 0.05, force: 0.55 * f }, { x: q.x + ec2, y: q.y + ec2 * 1.4, l: q.l * 0.94, h: q.h * 0.94, a: q.a, flou: H * 0.055, force: 0.5 * f }]; }
  s.air.avance = v; s.air.force = page.ton === 'nuit' && v > T.coupe - 0.05 ? 1 - wifi.noir * 0.7 : 0;
  vAvant = v;
}
/** Le visiteur lâche la photo : elle part. */
export function partir(q: { x: number; y: number }) { if (lancer.etat > 1) return; lancer.etat = 2; lancer.t = 0; frapper({ voix: 'part', force: 0.45, x: q.x, y: q.y }); }
/** Il coupe le Wi‑Fi : les blocs déjà partis restent en l'air. */
export function couperWifi() { if (wifi.etat === 0 || wifi.etat === 3) { const v = page.v, pv = t(v, T.direct[0] + 0.04, T.direct[1] - 0.1); wifi.p = pv > 0.3 && pv < 0.66 ? pv : 0.48; wifi.etat = 1; } }
export function retablirWifi() { if (wifi.etat === 1) wifi.etat = 2; }
