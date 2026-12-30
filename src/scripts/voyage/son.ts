// Le son du geste, synthétisé : un souffle quand la photo part, une goutte
// quand elle arrive. Aucun fichier, muet par défaut.
import type { Voix } from './bus';
let ctx: AudioContext | null = null;
let actif = false;
try { actif = localStorage.getItem('droplet-son') === 'oui'; } catch {}

export const sonActif = () => actif;
export function reglerSon(oui: boolean) {
  actif = oui;
  try { localStorage.setItem('droplet-son', oui ? 'oui' : 'non'); } catch {}
  if (oui) { ctx ??= new AudioContext(); void ctx.resume(); jouer('pose', 0.8); }
}
export function jouer(voix: Voix, force = 1) {
  if (!actif || document.hidden) return;
  // Avant tout geste, le navigateur refuse le son : on n'essaie pas.
  if (!ctx) { if (!navigator.userActivation?.hasBeenActive) return; ctx = new AudioContext(); }
  if (ctx.state !== 'running') { void ctx.resume(); return; }
  const c = ctx, t = c.currentTime, sortie = c.createGain(); sortie.gain.value = 0.3 * force; sortie.connect(c.destination);
  if (voix === 'part') {
    const d = 0.42, n = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = n.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); b.buffer = n; f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(2600, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    b.connect(f).connect(g).connect(sortie); b.start(t); return;
  }
  // La goutte : une note qui monte très vite, et s'éteint.
  const o = c.createOscillator(), g = c.createGain(), f = voix === 'pose' ? 520 : 760;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.09);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + 0.36);
}
