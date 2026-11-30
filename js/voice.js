// Lecture des voix enregistrées par Web Audio (et non par un élément <audio>).
// Pourquoi : sur un vieil iPad (iOS 12), un élément <audio> créé hors d'un toucher refuse de jouer :
// l'histoire passait le générique (son généré) puis restait muette. Web Audio, lui, est débloqué au premier
// toucher (voir unlockAudio) et joue ensuite tout seul, page après page, même la nuit sans toucher l'écran.
// Code lu par Safari 12 : pas de ?. ni ??.
import { audioContext } from './sound.js';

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
export function bufferPlayer(buf, onended) {
  const ac = audioContext();
  const gain = ac.createGain(); gain.connect(ac.destination);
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
    stop() { playing = false; stopSrc(); try { gain.disconnect(); } catch (e) { /* rien */ } },
  };
  return p;
}
