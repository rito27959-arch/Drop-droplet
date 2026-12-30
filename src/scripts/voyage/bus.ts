// Une onde, et tout ce qui y répond (3D, papier, titre, son).
export type Voix = 'part' | 'pose' | 'bloc';
export type Frappe = { voix: Voix; force: number; x?: number; y?: number };
type Oreille = (f: Frappe) => void;
const oreilles = new Set<Oreille>();
export const ecouter = (o: Oreille) => { oreilles.add(o); return () => oreilles.delete(o); };
export const frapper = (f: Frappe) => oreilles.forEach((o) => o(f));

/** L'état de la page, relu une fois par image par le mouvement et lu par la scène. */
export const page = { y: 0, L: 1, H: 1, /** Un pas du voyage (px) : la hauteur du cadre collant. */ U: 1, ton: 'jour', px: 0, py: 0, v: -1, decal: 0, rtl: false, langue: 'fr' };
export type Zone = { haut: number; gauche: number; largeur: number; hauteur: number; el: HTMLElement; colle: boolean };
export const zones = new Map<string, Zone>();

/** Le geste : 0 la photo attend, 1 elle suit le doigt, 2 elle vole, 3 elle est dans l'autre appareil, 4 elle revient. */
export const lancer = { etat: 0 as 0 | 1 | 2 | 3 | 4, t: 0, /** écart au doigt (px) */ dx: 0, dy: 0, /** élan (px/s) */ vx: 0, vy: 0, attente: 0, fois: 0 };

/** Le Wi‑Fi : 0 rien, 1 coupé (les blocs attendent), 2 rétabli (ils repartent), 3 tout est arrivé. */
export const wifi = { etat: 0 as 0 | 1 | 2 | 3, p: 0.5, noir: 0, t: 0 };
