// Le voyage de l'accueil, en hauteurs d'écran depuis le haut.
// Un seul endroit pour les durées : la page, la 3D et les liens s'y réfèrent.
export const PROJ = 1.35;
const L0 = 5.95, FIN = L0 + 4 * PROJ;
export const T = {
  /** La photo part vers nous… */ part: [0.22, 1.05],
  /** … emplit l'écran, … */ plein: [1.05, 2.0],
  /** … et c'est l'écran d'un téléphone. */ coupe: 2.0,
  choisir: [2.35, 3.12], direct: [3.3, 4.75], arrive: [4.95, 5.55],
  /** Entre ces deux points, on peut couper le Wi‑Fi. */ wifi: [3.5, 4.7],
  lieux: L0, fin: FIN, pose: FIN + 0.42, total: FIN + 0.95,
};
export const debutLieu = (i: number) => T.lieux + i * PROJ;
/** Les quatre lieux, puis le bleu de la fin. */
export const ACCENTS = ['#2fcf83', '#ffcb2e', '#ff4d6d', '#ff7a1f', '#0a6cff'];
/** Le fond du monde : ivoire, nuit, couleurs, bleu. */
export const tonVoyage = (v: number) => (v < 0.82 ? 'jour' : v < T.lieux - 0.2 ? 'nuit' : v < T.fin - 0.22 ? 'accent' : 'bleu');
