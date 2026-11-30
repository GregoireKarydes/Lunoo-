// « Mastering » des voix : rendre l'enregistrement d'un téléphone propre, chaleureux et régulier.
// Tout se fait dans le navigateur, sans serveur. Pour chaque page :
//   1. on coupe les silences du début et de la fin ;
//   2. filtre des graves parasites (souffle, chocs), un léger nettoyage du médium ;
//   3. compression très douce (on garde la voix naturelle : pas de porte de bruit, qui hachait les fins de mots) ;
//   4. même volume pour toutes les pages et toutes les voix, sans trop remonter le bruit de fond ;
//   5. encodage MP3 de bonne qualité (44,1 kHz, 96 kbit/s), lisible partout, même sur les vieux iPad. Sinon, WAV.
// Code lu aussi par Safari 12 : pas de ?. ni ??.
import { audioContext } from './sound.js';

const RATE = 44100;
const KBPS = 96; // mono 44,1 kHz : une page d'une minute pèse environ 720 Ko

let lamePromise = null;
/** Charge l'encodeur MP3 à la demande (il n'est utile que pour enregistrer). */
export function loadLame() {
  if (window.lamejs) return Promise.resolve(true);
  if (!lamePromise) {
    lamePromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/lame.min.js';
      s.onload = () => resolve(!!window.lamejs);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }
  return lamePromise;
}

function decode(buf) {
  const ac = audioContext();
  return new Promise((resolve, reject) => ac.decodeAudioData(buf, resolve, reject));
}

const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;

// Mono à 22 050 Hz, sans traitement (pour l'analyse).
async function toMono(decoded) {
  const len = Math.max(1, Math.ceil(decoded.duration * RATE));
  const off = new (OAC())(1, len, RATE);
  const src = off.createBufferSource(); src.buffer = decoded; src.connect(off.destination); src.start(0);
  const out = await off.startRendering();
  return out.getChannelData(0);
}

// Énergie par tranche de 20 ms.
function frames(pcm) {
  const n = Math.round(RATE * 0.02), out = [];
  for (let i = 0; i < pcm.length; i += n) {
    let s = 0; const end = Math.min(pcm.length, i + n);
    for (let k = i; k < end; k++) s += pcm[k] * pcm[k];
    out.push(Math.sqrt(s / Math.max(1, end - i)));
  }
  return out;
}
const percentile = (arr, p) => { const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0; };

/**
 * Analyse d'une prise (pour le coach du studio) : durée de parole, niveau, saturation, bruit de fond.
 * Renvoie { duration, speech, peak, rms, floor, start, end }.
 */
export async function analyse(blob) {
  const decoded = await decode(await new Response(blob).arrayBuffer());
  const pcm = await toMono(decoded);
  return analysePcm(pcm);
}
function analysePcm(pcm) {
  const fr = frames(pcm);
  const floor = percentile(fr, 0.1);
  const thr = Math.max(floor * 3, 0.012);
  let first = fr.findIndex((v) => v > thr);
  let last = fr.length - 1; while (last > 0 && fr[last] <= thr) last--;
  if (first < 0) { first = 0; last = fr.length - 1; }
  let peak = 0, clip = 0; for (let i = 0; i < pcm.length; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; if (a > 0.97) clip++; }
  const speechFrames = fr.filter((v) => v > thr);
  const rms = speechFrames.length ? Math.sqrt(speechFrames.reduce((s, v) => s + v * v, 0) / speechFrames.length) : 0;
  return { duration: pcm.length / RATE, speech: speechFrames.length * 0.02, peak, clip: clip / Math.max(1, pcm.length), rms, floor, thr, start: first * 0.02, end: (last + 1) * 0.02 };
}

function toWav(pcm) {
  const buf = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(buf);
  const str = (o, s) => { for (let k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let k = 0; k < pcm.length; k++) { const x = Math.max(-1, Math.min(1, pcm[k])); v.setInt16(44 + k * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return new Blob([buf], { type: 'audio/wav' });
}

function toMp3(pcm) {
  const enc = new window.lamejs.Mp3Encoder(1, RATE, KBPS);
  const s16 = new Int16Array(pcm.length);
  for (let k = 0; k < pcm.length; k++) { const x = Math.max(-1, Math.min(1, pcm[k])); s16[k] = x < 0 ? x * 0x8000 : x * 0x7fff; }
  const parts = [], step = 1152 * 20;
  for (let i = 0; i < s16.length; i += step) { const b = enc.encodeBuffer(s16.subarray(i, i + step)); if (b.length) parts.push(new Uint8Array(b)); }
  const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end));
  return new Blob(parts, { type: 'audio/mpeg' });
}

/**
 * Traite une prise. Renvoie { blob, trim, info, frames } : info = analyse de la prise brute (pour le coach),
 * frames = énergie par tranche de 20 ms de la prise brute (pour placer les bruitages), trim = secondes coupées au début (pour recaler les bruitages placés).
 */
export async function masterTake(blob) {
  const decoded = await decode(await new Response(blob).arrayBuffer());
  const raw = await toMono(decoded);
  const a = analysePcm(raw);
  // 1. Silences : on garde un petit souffle avant la première syllabe et une respiration à la fin.
  // Seuil très bas et relatif au bruit de la pièce : une fin murmurée (« Bonne nuit… ») n'est jamais coupée.
  const fr0 = frames(raw), low = Math.max(a.floor * 2.2, 0.0025);
  let f0 = 0; while (f0 < fr0.length && fr0[f0] <= low) f0++;
  let f1 = fr0.length - 1; while (f1 > f0 && fr0[f1] <= low) f1--;
  if (f0 >= fr0.length) { f0 = 0; f1 = fr0.length - 1; }
  const start = Math.max(0, Math.min(a.start, f0 * 0.02) - 0.3), end = Math.min(a.duration, Math.max(a.end, (f1 + 1) * 0.02) + 0.9);
  const trimmed = raw.subarray(Math.floor(start * RATE), Math.ceil(end * RATE));
  // 2 et 3. Filtres et compression douce : une passe hors temps réel.
  const off = new (OAC())(1, trimmed.length, RATE);
  const b = off.createBuffer(1, trimmed.length, RATE); b.getChannelData(0).set(trimmed);
  const src = off.createBufferSource(); src.buffer = b;
  const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 75; hp.Q.value = 0.6;
  const mud = off.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 300; mud.Q.value = 1; mud.gain.value = -1.5;
  const pres = off.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3500; pres.Q.value = 0.8; pres.gain.value = 1.2;
  const comp = off.createDynamicsCompressor();
  comp.threshold.value = -22; comp.knee.value = 14; comp.ratio.value = 2.2; comp.attack.value = 0.012; comp.release.value = 0.3;
  src.connect(hp); hp.connect(mud); mud.connect(pres); pres.connect(comp); comp.connect(off.destination);
  src.start(0);
  const out = (await off.startRendering()).getChannelData(0);
  // 4. Volume : même niveau de parole pour toutes les pages, sans saturer ni trop remonter le bruit de fond.
  const b2 = analysePcm(out);
  let gain = b2.rms ? 0.11 / b2.rms : 1;
  gain = Math.min(gain, 4);
  let peak = 0;
  for (let k = 0; k < out.length; k++) { out[k] *= gain; const v = Math.abs(out[k]); if (v > peak) peak = v; }
  if (peak > 0.9) { const r = 0.9 / peak; for (let k = 0; k < out.length; k++) out[k] *= r; }
  // Fondu très court au début et à la fin (pas de clic).
  const fade = Math.min(out.length >> 1, Math.round(RATE * 0.02));
  for (let k = 0; k < fade; k++) { out[k] *= k / fade; out[out.length - 1 - k] *= k / fade; }
  // 6. Encodage.
  const mp3 = await loadLame();
  return { blob: mp3 ? toMp3(out) : toWav(out), trim: start, info: a, frames: frames(raw) };
}
