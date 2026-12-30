// Le plateau : six téléphones, deux ordinateurs et la photo, dans un seul
// monde et sous une seule caméra. L'unité est la hauteur de l'écran.
import {
  AnimationMixer, Color, DirectionalLight, DoubleSide, Group, LoopOnce, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  QuadraticBezierCurve3, Quaternion, Scene, ShaderMaterial, TextureLoader, TubeGeometry, Vector3, Euler, type AnimationAction, type Object3D, type Texture, type WebGLRenderer,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { page } from '../bus';
import { melange, type Vue } from './vue';
import { Photo, RAPPORT } from './photo';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, ''), RAD = Math.PI / 180;
export const NTEL = 6, NORDI = 2, NCOPIES = 5;

/** Un appareil : sa place (x, y, z en hauteurs d'écran), sa taille t (hauteur du
    téléphone, largeur de l'ordinateur), ses angles, son écran. */
export type Obj = { x: number; y: number; z: number; rx: number; ry: number; rz: number; t: number; lum: number; anneaux: number; fondu: number; ouvert: number };
export const obj = (o: Partial<Obj>): Obj => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, t: 0, lum: 1, anneaux: 0, fondu: 0, ouvert: 1, ...o });

const chargeur = new TextureLoader();
const images = new Map<string, Promise<Texture>>(), pretes = new Map<string, Texture>();
export const image = (nom: string, retourne = false) => {
  let p = images.get(nom);
  if (!p) images.set(nom, (p = chargeur.loadAsync(`${BASE}/voyage/${nom}.webp`).then((t) => { t.flipY = retourne; t.anisotropy = 8; pretes.set(nom, t); return t; })));
  return p;
};
/** L'écran : la capture A, la capture B, leur fondu, la lumière, et l'onde de réception. */
const matEcran = (ratio: number) => new ShaderMaterial({
  uniforms: { uA: { value: null }, uB: { value: null }, uFondu: { value: 0 }, uLum: { value: 1 }, uAnneaux: { value: 0 }, uT: { value: 0 }, uC: { value: new Color().setStyle('#0a6cff', '') }, uR: { value: ratio } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D uA,uB;uniform float uFondu,uLum,uAnneaux,uT,uR;uniform vec3 uC;
  void main(){vec2 q=(vUv-.5)*vec2(uR,1.);float d=length(q);
  // L'écran suivant s'ouvre comme une onde, depuis le milieu.
  float bord=uFondu*max(1.,uR)*.78;float o=uFondu>=1.?1.:uFondu<=0.?0.:smoothstep(bord+.004,bord-.004,d);float an=uFondu>0.&&uFondu<1.?smoothstep(.012,.0,abs(d-bord-.02))+smoothstep(.006,.0,abs(d-bord-.055)):0.;
  vec3 c=mix(texture2D(uA,vUv).rgb,texture2D(uB,vUv).rgb,o);c=mix(c,uC,min(1.,an));
  float a=fract(d*5.5-uT*.55),w=fwidth(d*5.5);float ann=smoothstep(.0,w*1.5,a)*(1.-smoothstep(.2,.2+w*1.5,a))*smoothstep(.75,.1,d);
  c=mix(c,mix(vec3(.02,.025,.035),uC,max(ann,1.-smoothstep(.028,.032,d))),uAnneaux);
  c=mix(vec3(.018,.02,.026),c,uLum);gl_FragColor=vec4(c,1.);}`,
});

class Appareil {
  g = new Group(); e = obj({}); ecran: ShaderMaterial; dalle!: Object3D;
  private mixeur?: AnimationMixer; private ouvre?: AnimationAction;
  constructor(g: GLTF, public ordi: boolean, premier: boolean) {
    const o = premier ? g.scene : g.scene.clone(true); this.ecran = matEcran(ordi ? 1.6 : 0.45);
    o.traverse((m) => {
      const x = m as Mesh; if (!x.isMesh) return;
      if (m.name === 'Ecran') { x.material = this.ecran; this.dalle = m; return; }
      const w = x.material as MeshStandardMaterial; if (!w.isMeshStandardMaterial || !premier) return;
      w.envMapIntensity = 1.3; if (w.transparent) { w.opacity = 0.03; w.envMapIntensity = 0.35; }
    });
    this.g.add(o); this.g.visible = false;
    if (g.animations[0]) { this.mixeur = new AnimationMixer(o); this.ouvre = this.mixeur.clipAction(g.animations[0]); this.ouvre.setLoop(LoopOnce, 1); this.ouvre.clampWhenFinished = true; this.ouvre.play(); this.ouvre.paused = true; }
  }
  poser(e: Obj, t: number, i: number) {
    this.e = e; this.g.visible = e.t > 0.002; if (!this.g.visible) return;
    this.g.position.set(e.x, e.y + Math.sin(t * 0.8 + i * 1.7) * 0.004 * Math.min(1, e.t * 2), e.z); this.g.rotation.set(e.rx * RAD, e.ry * RAD, e.rz * RAD); this.g.scale.setScalar(e.t / (this.ordi ? 0.36 : 0.163));
    if (this.ouvre && this.mixeur) { this.ouvre.time = e.ouvert * this.ouvre.getClip().duration; this.mixeur.update(0); }
    const u = this.ecran.uniforms; u.uLum.value = e.lum; u.uAnneaux.value = e.anneaux; u.uFondu.value = e.fondu; u.uT.value = t; this.g.updateMatrixWorld(true);
  }
  ecrans(a: string, b = a) { const u = this.ecran.uniforms, x = pretes.get(a), y = pretes.get(b); if (x) u.uA.value = x; else void image(a); if (y) u.uB.value = y; else void image(b); }
  /** Où se pose la photo sur cet écran : (x, y) en fraction de l'écran depuis son centre, h = hauteur du tirage. */
  place(x: number, y: number, h: number, sort = 0): Matrix4 {
    const l = this.ordi ? 0.3016 : 0.0678, H = this.ordi ? 0.1885 : 0.1506, m = new Matrix4();
    // Le plan de l'écran, dans le repère du modèle : x à droite, « haut » et « devant » selon le modèle.
    const R = new Matrix4().makeBasis(new Vector3(1, 0, 0), this.ordi ? new Vector3(0, 0, 1) : new Vector3(0, 0, -1), this.ordi ? new Vector3(0, -1, 0) : new Vector3(0, 1, 0));
    const q = new Quaternion(), p = new Vector3(), s = new Vector3(); this.dalle.matrixWorld.decompose(p, q, s);
    const k = this.e.t / (this.ordi ? 0.36 : 0.163), r = new Matrix4().makeRotationFromQuaternion(q).multiply(R);
    const d = new Vector3(x * l * k, y * H * k, (0.0012 + sort) * k).applyMatrix4(r); const hh = h * H * k;
    m.copy(r).scale(new Vector3(hh, hh, Math.min(hh, 0.1 * k))); m.setPosition(p.add(d)); return m;
  }
}

/** Une place libre dans l'espace. */
export type Libre = { x: number; y: number; z: number; h: number; rx: number; ry: number; rz: number };
export function matrice(l: Libre) { return new Matrix4().compose(new Vector3(l.x, l.y, l.z), new Quaternion().setFromEuler(new Euler(l.rx * RAD, l.ry * RAD, l.rz * RAD, 'YXZ')), new Vector3(l.h, l.h, l.h)); }
const pA = new Vector3(), qA = new Quaternion(), sA = new Vector3(), pB = new Vector3(), qB = new Quaternion(), sB = new Vector3();
/** D'une place à l'autre d'un seul tenant : une courbe, et des tours sur soi-même. */
export function voler(a: Matrix4, b: Matrix4, k: number, arc: [number, number, number], tours: [number, number, number] = [0, 0, 0], kt = k) {
  a.decompose(pA, qA, sA); b.decompose(pB, qB, sB); const s = Math.sin(Math.PI * k);
  const p = pA.clone().lerp(pB, k).add(new Vector3(...arc).multiplyScalar(s)), q = qA.clone().slerp(qB, k).multiply(new Quaternion().setFromEuler(new Euler(tours[0] * 2 * Math.PI * kt, tours[1] * 2 * Math.PI * kt, tours[2] * 2 * Math.PI * kt)));
  const f = (x: number, y: number) => Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * k); return new Matrix4().compose(p, q, new Vector3(f(sA.x, sB.x), f(sA.y, sB.y), f(sA.z, sB.z)));
}

export class Plateau {
  scene = new Scene(); private pivot = new Group(); cam = new PerspectiveCamera(); private v: Vue | null = null; cible: Vue | null = null;
  tels: Appareil[] = []; ordis: Appareil[] = []; etats = { tels: Array.from({ length: NTEL }, () => obj({})), ordis: Array.from({ length: NORDI }, () => obj({})) };
  carte: Photo; copies: Photo[]; private fil: Mesh; private uFil: ShaderMaterial['uniforms']; private cleFil = '';
  private cle = new DirectionalLight('#ffffff', 1.7); private contre = new DirectionalLight('#7db0ff', 0.9);
  constructor(tel: GLTF, ordi: GLTF, env: Texture, img: Texture, petite: Texture) {
    this.scene.environment = env; this.cle.position.set(1.4, 2.2, 1.6); this.contre.position.set(-1.8, 0.9, -1.6); this.scene.add(this.pivot, this.cle, this.contre);
    for (let i = 0; i < NTEL; i++) this.tels.push(new Appareil(tel, false, i === 0)); for (let i = 0; i < NORDI; i++) this.ordis.push(new Appareil(ordi, true, i === 0));
    // Les copies d'abord : le premier modèle prête ses matières aux autres.
    this.pivot.add(...this.tels.map((x) => x.g), ...this.ordis.map((x) => x.g));
    this.carte = new Photo(img); this.copies = Array.from({ length: NCOPIES }, () => new Photo(petite)); this.pivot.add(this.carte.m, ...this.copies.map((c) => c.m));
    this.uFil = { uP: { value: 0 }, uT: { value: 0 }, uC: { value: new Color().setStyle('#0a6cff', '') } };
    this.fil = new Mesh(new PlaneGeometry(0.001, 0.001), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: this.uFil,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float uP,uT;uniform vec3 uC;void main(){float t=vUv.x;float a=smoothstep(.0,.1,t)*smoothstep(1.,.9,t)*smoothstep(.42,.5,abs(fract(t*15.-uT*1.1)-.5)*2.)*uP;if(a<.02)discard;gl_FragColor=vec4(uC,a);}' }));
    this.fil.visible = false; this.fil.renderOrder = 3; this.pivot.add(this.fil);
  }
  /** Le chemin du geste, en pointillés : de la photo à l'appareil. */
  chemin(a: { x: number; y: number; z: number } | null, b?: { x: number; y: number; z: number }, haut = 0.12, force = 1, couleur = '#0a6cff') {
    this.uFil.uP.value += ((a ? force : 0) - this.uFil.uP.value) * 0.12; this.fil.visible = this.uFil.uP.value > 0.02; (this.uFil.uC.value as Color).setStyle(couleur, '');
    if (!a || !b) return; const c = [a.x, a.y, a.z, b.x, b.y, b.z, haut].map((x) => x.toFixed(2)).join(); if (c === this.cleFil) return; this.cleFil = c;
    const A = new Vector3(a.x, a.y, a.z), B = new Vector3(b.x, b.y, b.z), M = A.clone().lerp(B, 0.5); M.y += haut * 2; M.z += 0.05; this.fil.geometry.dispose(); this.fil.geometry = new TubeGeometry(new QuadraticBezierCurve3(A, M, B), 60, 0.0034, 6);
  }
  /** Place les appareils : la photo a besoin de savoir où sont les écrans. */
  placer() { const t = performance.now() / 1000; this.pivot.updateMatrixWorld(true); this.tels.forEach((a, i) => a.poser(this.etats.tels[i], t, i)); this.ordis.forEach((a, i) => a.poser({ ...this.etats.ordis[i] }, t, i + 7)); this.carte.u.uT.value = t; this.copies.forEach((c) => { c.u.uT.value = t; }); this.uFil.uT.value = t; }
  ecran(p: Vector3) { const q = p.clone().project(this.cam); return { x: ((q.x + 1) / 2) * page.L, y: ((1 - q.y) / 2) * page.H, devant: q.z < 1 }; }
  /** La photo à l'écran (px) : son centre, sa taille, son angle. */
  cadre(m = this.carte.u.uA.value as Matrix4) { const f = (x: number, y: number) => this.ecran(new Vector3(x * RAPPORT, y, 0).applyMatrix4(m)); const c = f(0, 0), h = f(0, 0.5), b = f(0, -0.5), g = f(-0.5, 0), d = f(0.5, 0); return { x: c.x, y: c.y, h: Math.hypot(b.x - h.x, b.y - h.y), l: Math.hypot(d.x - g.x, d.y - g.y), a: Math.atan2(d.y - g.y, d.x - g.x) }; }
  cadreTel(i: number) { const m = this.tels[i].g.matrixWorld, f = (x: number, y: number) => this.ecran(new Vector3(x, y, 0).applyMatrix4(m)); const h = f(0, 0.0815), b = f(0, -0.0815), g = f(-0.0375, 0), d = f(0.0375, 0); return { x: (h.x + b.x) / 2, y: (h.y + b.y) / 2, h: Math.hypot(b.x - h.x, b.y - h.y), l: Math.hypot(d.x - g.x, d.y - g.y), a: Math.atan2(d.y - g.y, d.x - g.x) }; }
  /** Où chaque appareil touche le sol, pour son ombre. */
  sols() {
    const o: { x: number; y: number; l: number; h: number; lum: number }[] = [];
    for (const a of [...this.ordis, ...this.tels]) { if (!a.g.visible) continue; const m = a.g.matrixWorld, l = a.ordi ? 0.17 : 0.0375, f = (x: number, y: number) => this.ecran(new Vector3(x, y, 0).applyMatrix4(m)); const y = a.ordi ? 0 : -0.0815, g = f(-l, y), d = f(l, y), h = f(0, a.ordi ? 0.2 : 0.0815); if (!g.devant || !d.devant) continue; const w = Math.abs(d.x - g.x), c = (g.x + d.x) / 2; if (c < -w || c > page.L + w || g.y > page.H * 1.25) continue; o.push({ x: c, y: (g.y + d.y) / 2, l: w, h: Math.abs(g.y - h.y) * (a.ordi ? 0.2 : 1), lum: a.e.lum }); }
    return o;
  }
  get visible() { return !!this.cible; }
  /** La caméra. À appeler avant de placer quoi que ce soit au pixel près. */
  viser(dt: number) {
    if (!this.cible) { this.v = null; return; }
    this.v = this.v ? melange(this.v, this.cible, 1 - Math.exp(-dt * 30)) : { ...this.cible };
    const v = this.v, t = performance.now() / 1000, calme = Math.min(1, Math.max(0, (v.d - 0.25) / 0.7)), az = (v.az + (Math.sin(t * 0.37) * 1.1 + page.px * 2.6) * calme) * RAD, el = (v.el + (Math.sin(t * 0.29 + 1) * 0.7 + page.py * 1.8) * calme) * RAD, c = this.cam;
    const g = new Vector3(v.tx, v.ty, v.tz); c.up.set(0, 1, 0); c.position.copy(g).addScaledVector(new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), v.d); c.lookAt(g); c.rotateZ((v.roul + Math.sin(t * 0.23) * 0.35 * calme) * RAD);
    const n = Math.max(0.0015, v.d * 0.05), f = v.d + 6, pp = n / (v.d * v.s); c.near = n; c.far = f; c.updateMatrixWorld(true);
    c.projectionMatrix.makePerspective(-v.x * pp, (page.L - v.x) * pp, v.y * pp, -(page.H - v.y) * pp, n, f, c.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  /** Sans attendre : la caméra saute d'un plan à l'autre (le raccord est caché par la photo). */
  couper() { this.v = null; }
  rendre(r: WebGLRenderer) { if (!this.cible) return; r.clearDepth(); r.render(this.scene, this.cam); }
}
