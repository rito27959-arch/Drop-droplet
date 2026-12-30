// La toile unique, persistante derrière la page.
import { ACESFilmicToneMapping, EquirectangularReflectionMapping, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ecouter, page } from '../bus';
import { Air } from './air';
import { image, Plateau } from './plateau';
import { Papier } from './papier';
import { mettreEnScene } from './choregraphie';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export type Scene3D = { plateau: Plateau; papier: Papier; air: Air };

export async function creerScene(renoncer: () => void) {
  const toile = document.getElementById('scene') as HTMLCanvasElement;
  const r = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance', premultipliedAlpha: true });
  r.autoClear = false; r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
  const plafond = () => Math.min(devicePixelRatio || 1, 2);
  let dpr = plafond(), mort = false;
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mort = true; renoncer(); });
  const l = page.langue, gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pmrem = new PMREMGenerator(r);
  const env = new HDRLoader().loadAsync(`${BASE}/voyage/env/studio-256.hdr`).then((t) => { t.mapping = EquirectangularReflectionMapping; const e = pmrem.fromEquirectangular(t).texture; t.dispose(); pmrem.dispose(); return e; });
  const papier = new Papier(true), air = new Air();
  await document.fonts?.load('700 38px "JetBrains Mono"').catch(() => {});
  const [t, o, e, img, petite] = await Promise.all([gltf.loadAsync(`${BASE}/voyage/modeles/telephone.glb`), gltf.loadAsync(`${BASE}/voyage/modeles/portable.glb`), env, image('photos/coucher', true), image('photos/coucher-m', true), image(`ecrans/accueil-${l}`), image(`ecrans/arrivee-${l}`)]);
  const s: Scene3D = { plateau: new Plateau(t, o, e, img, petite), papier, air };
  // Les écrans des lieux suivants arrivent ensuite, sans retenir l'ouverture.
  void Promise.all(['offre', 'hote', 'ordi', 'ordi2'].map((n) => image(`ecrans/${n}-${l}`))).catch(() => {});
  const taille = () => { r.setPixelRatio(dpr); r.setSize(page.L, page.H, false); papier.taille(page.L, page.H, dpr); };
  taille(); r.compile(s.plateau.scene, new PerspectiveCamera());
  ecouter((f) => { papier.frappe(f.x ?? page.L / 2, f.y ?? page.H / 2, f.force); papier.bat = Math.max(papier.bat, f.force); });

  let propre = false, baisse = false; const temps: number[] = [], essai = new URLSearchParams(location.search).has('essai');
  let atelier = false;
  function dessiner(dt: number) {
    if (mort) return;
    if (atelier) { r.clear(); s.plateau.rendre(r); return; }
    const cache = page.ton === 'cache'; if (cache) { if (!propre) { r.clear(); propre = true; } return; } propre = false;
    mettreEnScene(s, dt);
    r.clear(); papier.rendre(r, dt); air.avancer(dt, dpr); air.rendre(r, 0); s.plateau.rendre(r); air.rendre(r, 1);
    // La définition s'ajuste seule quand les images ralentissent, et remonte quand il y a de la marge.
    if (essai) return; temps.push(dt * 1000);
    if (temps.length >= 45) {
      const m = [...temps].sort((a, b) => a - b)[22]; temps.length = 0; const avant = dpr;
      if (m > 21 && dpr > 0.6) dpr = Math.max(0.6, dpr * 0.84); else if (m < 12 && dpr < plafond() && !baisse) dpr = Math.min(plafond(), dpr * 1.12);
      if (dpr < avant) baisse = true; if (dpr !== avant) taille();
    }
  }
  return {
    image: dessiner, /** Pour les images fixes du site, faites hors ligne. */ atelier: () => { atelier = true; },
    nouvellePage() { dpr = Math.min(dpr, plafond()); taille(); papier.titre(dpr); propre = false; },
    toucher: (x: number, y: number, saut?: boolean) => papier.toucher(x, y, saut),
    /** La photo et le téléphone qui l'attend, à l'écran. */
    photo: () => s.plateau.cadre(),
    tel: (i: number) => s.plateau.cadreTel(i),
  };
}
