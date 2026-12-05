// Lecture des voix enregistrées par Web Audio (et non par un élément <audio>).
// Pourquoi : sur un vieil iPad (iOS 12), un élément <audio> créé hors d'un toucher refuse de jouer :
// l'histoire passait le générique (son généré) puis restait muette. Web Audio, lui, est débloqué au premier
// toucher (voir unlockAudio) et joue ensuite tout seul, page après page, même la nuit sans toucher l'écran.
// Code lu par Safari 12 : pas de ?. ni ??.
import { audioContext, storyOut, storyVolume } from './sound.js';

/** Décode une page audio (MP3, AAC, WAV) en AudioBuffer. */
const readBuf = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result); r.onerror = () => reject(r.error);
  r.readAsArrayBuffer(blob);
});
export function decodeBlob(blob) {
  return readBuf(blob).then((buf) => new Promise((resolve, reject) => {
    audioContext().decodeAudioData(buf, resolve, () => reject(new Error('Son illisible')));
  }));
}

/** Durée d'une page (s), 0 si illisible. Décodée une par une pour ne pas saturer la mémoire d'une vieille tablette. */
export function blobDuration(blob) {
  return decodeBlob(blob).then((b) => b.duration, () => 0);
}

/**
 * Lecteur d'un AudioBuffer avec pause, reprise et saut : { play(at?), pause(), seek(at), stop(), currentTime, duration, paused, ended }.
 * Rappels facultatifs : onplay(), onpause(), onended().
 */
// Niveau de voix visé (le même pour toutes les voix et toutes les pages), bien au-dessus de l'ambiance.
const VOICE_RMS = 0.13;

/**
 * Gain qui amène la parole au niveau visé, quel que soit l'enregistrement (ancien, non traité, téléphone peu sensible).
 * On mesure l'énergie des passages parlés seulement (pas les silences).
 */
export function voiceGain(buf) {
  if (buf.voiceGain) return buf.voiceGain;
  const d = buf.getChannelData(0), win = Math.max(1, Math.floor(buf.sampleRate * 0.03)), lv = [];
  for (let i = 0; i + win <= d.length; i += win) {
    let s = 0; for (let k = i; k < i + win; k += 3) s += d[k] * d[k];
    lv.push(Math.sqrt(s / Math.ceil(win / 3)));
  }
  const sorted = lv.slice().sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)] || 0;
  const speech = lv.filter((v) => v > Math.max(floor * 3, 0.004));
  const rms = speech.length ? Math.sqrt(speech.reduce((a, v) => a + v * v, 0) / speech.length) : 0;
  buf.voiceGain = rms ? Math.max(0.6, Math.min(10, VOICE_RMS / rms)) : 1;
  return buf.voiceGain;
}

export function bufferPlayer(buf, onended) {
  const ac = audioContext();
  // Voix : remise à niveau, puis un limiteur doux pour monter sans jamais saturer.
  const gain = ac.createGain(); gain.gain.value = voiceGain(buf);
  // Un peu de présence (+3 dB vers 3 kHz) : la voix « passe devant » sur le petit haut-parleur d'une tablette.
  const pres = ac.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3000; pres.Q.value = 0.9; pres.gain.value = 3;
  const lim = ac.createDynamicsCompressor();
  lim.threshold.value = -9; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.12;
  gain.connect(pres); pres.connect(lim); lim.connect(storyOut());
  let src = null, t0 = 0, off = 0, playing = false, ended = false;
  const stopSrc = () => {
    if (!src) return;
    const s = src; src = null;
    try { s.onended = null; s.stop(0); } catch (e) { /* déjà arrêté */ }
    try { s.disconnect(); } catch (e) { /* rien */ }
  };
  const p = {
    onplay: null, onpause: null,
    get duration() { return buf.duration; },
    get paused() { return !playing; },
    get ended() { return ended; },
    get currentTime() { return playing ? Math.min(buf.duration, off + (ac.currentTime - t0)) : off; },
    play(at) {
      if (at != null) off = Math.max(0, Math.min(at, buf.duration - 0.02));
      if (ended && at == null) off = 0;
      stopSrc(); ended = false;
      if (ac.state === 'suspended' && ac.resume) ac.resume();
      const s = ac.createBufferSource(); s.buffer = buf; s.connect(gain);
      s.onended = () => {
        if (s !== src || !playing) return;
        playing = false; ended = true; off = buf.duration; src = null;
        if (onended) onended();
      };
      src = s; t0 = ac.currentTime; s.start(0, off); playing = true;
      if (p.onplay) p.onplay();
      return Promise.resolve();
    },
    pause() { if (!playing) return; off = p.currentTime; playing = false; stopSrc(); if (p.onpause) p.onpause(); },
    seek(at) { if (playing) p.play(at); else { off = Math.max(0, Math.min(at, buf.duration - 0.02)); ended = false; } },
    stop() { playing = false; stopSrc(); try { gain.disconnect(); pres.disconnect(); lim.disconnect(); } catch (e) { /* rien */ } },
  };
  return p;
}

// Secours : un seul élément <audio>, « débloqué » pendant un vrai toucher. iOS accepte ensuite qu'il rejoue
// d'autres pages tout seul (un nouvel élément créé sans toucher serait refusé, et la page serait sautée).
let voiceEl = null;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA=';
export function primeVoiceElement() {
  if (voiceEl && voiceEl.primed) return;
  if (!voiceEl) { voiceEl = new Audio(); voiceEl.setAttribute('playsinline', ''); }
  try {
    voiceEl.src = SILENT;
    const p = voiceEl.play();
    if (p && p.then) p.then(() => { voiceEl.pause(); voiceEl.primed = true; }, () => {}); else voiceEl.primed = true;
  } catch (e) { /* rien */ }
}
export function voiceElement() { if (!voiceEl) { voiceEl = new Audio(); voiceEl.setAttribute('playsinline', ''); } window.__lunooVoiceEl = voiceEl; voiceEl.volume = storyVolume(); return voiceEl; }
