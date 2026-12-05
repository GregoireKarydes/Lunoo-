// Sons de Lunoo : générés par la tablette, ou de vrais enregistrements s'ils sont fournis dans assets/sons/.
// Deux canaux : l'ambiance du soir (bruit blanc, pluie…) et l'ambiance d'une histoire, jouée très bas sous la voix.
// Le volume est plafonné et le son s'arrête tout seul.

let ctx = null;

export function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Vieux iPad (iOS 12) : le son généré reste muet tant qu'il n'a pas été « débloqué » pendant un toucher.
// On le débloque à chaque toucher (un son vide), et la lecture d'une histoire le fait aussi tout de suite.
export function unlockAudio() {
  const ac = audioContext();
  if (ac.state === 'running' && unlockAudio.done) return;
  try {
    const s = ac.createBufferSource();
    s.buffer = ac.createBuffer(1, 1, 22050);
    s.connect(ac.destination); s.start(0);
    unlockAudio.done = true;
  } catch (e) { /* rien */ }
}
if (typeof document !== 'undefined') ['touchend', 'click', 'keydown'].forEach((e) => document.addEventListener(e, () => { try { unlockAudio(); } catch (er) { /* rien */ } }, true));
// Safari 12 : node.connect(x) ne renvoie rien, et a.connect(b).connect(c) plantait (donc aucun bruitage).
(function () {
  try {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC || !window.AudioNode) return;
    const t = new OAC(1, 1, 22050), g = t.createGain();
    if (g.connect(t.destination) !== undefined) return;
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest) { orig.apply(this, arguments); return dest; };
  } catch (e) { /* rien */ }
})();

const buffers = {};
function noiseBuffer(ac, kind) {
  if (buffers[kind]) return buffers[kind];
  const len = ac.sampleRate * 4;
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w * 0.5;
      else if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else { // brown
        last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5;
      }
    }
  }
  buffers[kind] = buf;
  return buf;
}

// Volume des histoires (voix, ambiance, bruitages, générique), réglable pendant la lecture.
// Tout ce qui sonne pendant une histoire passe par ce gain ; le son de la nuit a son propre réglage.
let storyBus = null, storyVol = 1;
export function storyOut() {
  const ac = audioContext();
  if (!storyBus || storyBus.context !== ac) {
    storyBus = ac.createGain();
    storyBus.gain.value = storyVol;
    storyBus.connect(ac.destination);
  }
  return storyBus;
}
export function setStoryVolume(v) {
  storyVol = Math.max(0, Math.min(1, Number(v)));
  if (isNaN(storyVol)) storyVol = 1;
  if (storyBus) { try { storyBus.gain.setTargetAtTime(storyVol, storyBus.context.currentTime, 0.05); } catch (e) { storyBus.gain.value = storyVol; } }
  const el = window.__lunooVoiceEl; if (el) el.volume = storyVol; // lecture de secours (élément audio)
}
export const storyVolume = () => storyVol;

// Un canal = un gain maître + la liste de ce qu'il faut arrêter.
function channel(ac, level, fadeIn = 3, dest) {
  const out = ac.createGain();
  out.gain.setValueAtTime(0, ac.currentTime);
  out.gain.linearRampToValueAtTime(level, ac.currentTime + fadeIn);
  out.connect(dest || ac.destination);
  return { out, nodes: [], alive: true };
}

function loopSource(ac, ch, kind) {
  const s = ac.createBufferSource();
  s.buffer = noiseBuffer(ac, kind); s.loop = true; s.start();
  ch.nodes.push(s);
  return s;
}

function filter(ac, type, freq, q) {
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
  return f;
}

function lfo(ac, ch, freq, depth, target, base) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.value = freq; g.gain.value = depth;
  target.value = base;
  o.connect(g); g.connect(target); o.start();
  ch.nodes.push(o);
}

// Événements ponctuels (grillons, crépitements, notes) : relancés à intervalle irrégulier.
function every(ch, minMs, maxMs, fn) {
  let t = null;
  const loop = () => { if (!ch.alive) return; fn(); t = setTimeout(loop, minMs + Math.random() * (maxMs - minMs)); };
  t = setTimeout(loop, minMs);
  ch.nodes.push({ stop: () => clearTimeout(t), disconnect() {} });
}

function blip(ac, out, freq, start, dur, vol, type = 'sine') {
  const o = ac.createOscillator(); const g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0005, start + dur);
  o.connect(g); g.connect(out); o.start(start); o.stop(start + dur + 0.05);
}

// ---------- Vrais sons enregistrés (facultatifs) ----------
// Si assets/sons/ contient amb-<ambiance>.mp3 ou fx-<bruitage>.mp3 (listés dans sons.json, généré au déploiement),
// ils remplacent les sons générés. Sinon, la tablette continue de fabriquer le son elle-même.
let soundList = null, listPromise = null;
const fileBufs = {}, fileLoading = {};
let ambOrder = [];
function loadList() {
  if (!listPromise) {
    listPromise = fetch('assets/sons/sons.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])
      .then((l) => { soundList = Array.isArray(l) ? l : ((l && l.files) || []); return soundList; });
  }
  return listPromise;
}
const hasFile = (n) => !!soundList && soundList.indexOf(n + '.mp3') >= 0;
function loadFile(n) {
  if (fileBufs[n]) return Promise.resolve(fileBufs[n]);
  if (!fileLoading[n]) {
    fileLoading[n] = fetch('assets/sons/' + n + '.mp3').then((r) => { if (!r.ok) throw new Error('absent'); return r.arrayBuffer(); })
      .then((b) => new Promise((res, rej) => audioContext().decodeAudioData(b, res, rej)))
      .then((buf) => {
        // Les MP3 commencent et finissent par quelques millisecondes de silence (encodeur) : on les saute
        // pour que l'ambiance boucle sans trou.
        let out = buf;
        if (n.indexOf('amb-') === 0) {
          // Ambiance : on retire le silence de l'encodeur (début et fin) et on fait démarrer la boucle à un endroit
          // pris au hasard, en recopiant le son (pas de loopStart ni de départ décalé : mal gérés par le vieux Safari,
          // l'ambiance s'arrêtait au lieu de boucler).
          const d0 = buf.getChannelData(0), lim = Math.min(d0.length, Math.floor(buf.sampleRate * 0.3));
          let a = 0; while (a < lim && Math.abs(d0[a]) < 1e-4) a++;
          let b = d0.length - 1; while (b > d0.length - lim && Math.abs(d0[b]) < 1e-4) b--;
          const len = Math.max(1, b + 1 - a), rot = Math.floor(Math.random() * len);
          out = audioContext().createBuffer(buf.numberOfChannels, len, buf.sampleRate);
          for (let c = 0; c < buf.numberOfChannels; c++) {
            const src = buf.getChannelData(c).subarray(a, a + len), dst = out.getChannelData(c);
            dst.set(src.subarray(rot), 0); dst.set(src.subarray(0, rot), len - rot);
          }
        }
        buf = out;
        // Niveau moyen du fichier (pour mixer l'ambiance à la bonne distance sous la voix).
        { const d = buf.getChannelData(0); let s2 = 0, c = 0; for (let i = 0; i < d.length; i += 7) { s2 += d[i] * d[i]; c++; } buf.rms = Math.sqrt(s2 / Math.max(1, c)) || 0.08; }
        fileBufs[n] = buf;
        // Vieille tablette : on ne garde en mémoire que les 4 dernières ambiances.
        if (n.indexOf('amb-') === 0) {
          ambOrder = ambOrder.filter((x) => x !== n).concat([n]);
          while (ambOrder.length > 4) { const old = ambOrder.shift(); delete fileBufs[old]; delete fileLoading[old]; }
        }
        return buf;
      })
      // Échec (mémoire d'un vieil iPad, réseau) : on pourra réessayer plus tard.
      .catch(() => { delete fileLoading[n]; return null; });
  }
  return fileLoading[n];
}
/** Précharge des sons (noms sans .mp3 : 'amb-foret', 'fx-hibou', 'generique'…). Ne bloque jamais plus de timeoutMs. */
export function preloadSounds(names, timeoutMs = 4000) {
  const work = loadList().then(() => Promise.all(names.filter(hasFile).map(loadFile)));
  return Promise.race([work, new Promise((r) => setTimeout(r, timeoutMs))]);
}
/** Les sons utiles pour une histoire (ambiances, bruitages, générique). */
export function storySoundNames(item) {
  const out = ['generique', 'fin'];
  if (item.amb) out.push('amb-' + item.amb);
  Object.keys(item.ambs || {}).forEach((k) => out.push('amb-' + item.ambs[k]));
  Object.keys(item.fx || {}).forEach((k) => out.push('fx-' + item.fx[k]));
  Object.keys(item.marks || {}).forEach((k) => (item.marks[k] || []).forEach((m) => out.push('fx-' + m.fx)));
  return out.filter((x, i) => out.indexOf(x) === i);
}
function playFile(ac, name, out, loop) {
  const buf = fileBufs[name]; if (!buf) return null;
  const s = ac.createBufferSource(); s.buffer = buf; s.loop = !!loop;
  s.connect(out);
  s.start(ac.currentTime + 0.03);
  return s;
}

function build(type, ac, ch) {
  const file = playFile(ac, 'amb-' + type, ch.out, true);
  ch.type = type;
  if (file) { ch.nodes.push(file); ch.file = true; return; }
  if (soundList === null || hasFile('amb-' + type)) loadList().then(() => { if (hasFile('amb-' + type)) loadFile('amb-' + type); }); // prêt pour la prochaine fois
  const out = ch.out;
  if (type === 'blanc') {
    loopSource(ac, ch, 'white').connect(filter(ac, 'lowpass', 9000)).connect(out);
  } else if (type === 'rose') {
    loopSource(ac, ch, 'pink').connect(out);
  } else if (type === 'pluie') {
    const g = ac.createGain();
    loopSource(ac, ch, 'pink').connect(filter(ac, 'bandpass', 2500, 0.4)).connect(g).connect(out);
    lfo(ac, ch, 0.13, 0.12, g.gain, 0.9);
    const lg = ac.createGain(); lg.gain.value = 0.6;
    loopSource(ac, ch, 'brown').connect(filter(ac, 'lowpass', 400)).connect(lg).connect(out);
  } else if (type === 'vagues') {
    const f = filter(ac, 'lowpass', 900);
    const g = ac.createGain();
    loopSource(ac, ch, 'pink').connect(f).connect(g).connect(out);
    lfo(ac, ch, 0.09, 0.45, g.gain, 0.55);
    lfo(ac, ch, 0.09, 500, f.frequency, 900);
  } else if (type === 'ronron') {
    const g = ac.createGain();
    const breath = ac.createGain();
    loopSource(ac, ch, 'brown').connect(filter(ac, 'lowpass', 260)).connect(g).connect(breath).connect(out);
    lfo(ac, ch, 24, 0.35, g.gain, 0.6);
    lfo(ac, ch, 0.28, 0.4, breath.gain, 0.6);
  } else if (type === 'coeur') {
    const g = ac.createGain(); g.gain.value = 0; g.connect(out);
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 52; o.connect(g); o.start();
    ch.nodes.push(o);
    every(ch, 968, 968, () => {
      const t = ac.currentTime + 0.05;
      [0, 0.28].forEach((dt, i) => {
        g.gain.setValueAtTime(0, t + dt);
        g.gain.linearRampToValueAtTime(i ? 0.6 : 0.9, t + dt + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.22);
      });
    });
  } else if (type === 'vent') {
    const f = filter(ac, 'bandpass', 500, 0.8);
    const g = ac.createGain();
    loopSource(ac, ch, 'pink').connect(f).connect(g).connect(out);
    lfo(ac, ch, 0.06, 280, f.frequency, 560);
    lfo(ac, ch, 0.11, 0.35, g.gain, 0.7);
  } else if (type === 'ruisseau') {
    const g = ac.createGain();
    loopSource(ac, ch, 'white').connect(filter(ac, 'bandpass', 1800, 1.2)).connect(g).connect(out);
    lfo(ac, ch, 3.1, 0.18, g.gain, 0.45);
    const g2 = ac.createGain();
    loopSource(ac, ch, 'pink').connect(filter(ac, 'bandpass', 3600, 2)).connect(g2).connect(out);
    lfo(ac, ch, 5.3, 0.12, g2.gain, 0.25);
  } else if (type === 'feu') {
    const lg = ac.createGain(); lg.gain.value = 0.7;
    loopSource(ac, ch, 'brown').connect(filter(ac, 'lowpass', 500)).connect(lg).connect(out);
    every(ch, 60, 420, () => { // crépitements
      const s = ac.createBufferSource(); s.buffer = noiseBuffer(ac, 'white');
      const g = ac.createGain(); const t = ac.currentTime;
      g.gain.setValueAtTime(0.5 + Math.random() * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.02 + Math.random() * 0.04);
      s.connect(filter(ac, 'highpass', 1500 + Math.random() * 2500)).connect(g).connect(out);
      s.start(t, Math.random() * 3); s.stop(t + 0.08);
    });
  } else if (type === 'nuit' || type === 'foret') {
    const lg = ac.createGain(); lg.gain.value = type === 'foret' ? 0.5 : 0.3;
    const f = filter(ac, 'bandpass', 600, 0.7);
    loopSource(ac, ch, 'pink').connect(f).connect(lg).connect(out);
    lfo(ac, ch, 0.07, 200, f.frequency, 600);
    if (type === 'nuit') { // grillons
      every(ch, 900, 2200, () => {
        const t = ac.currentTime, fr = 4200 + Math.random() * 500;
        for (let i = 0; i < 3; i++) blip(ac, out, fr, t + i * 0.06, 0.04, 0.025);
      });
    } else { // un hibou au loin
      every(ch, 9000, 16000, () => {
        const t = ac.currentTime;
        [0, 0.55].forEach((dt) => {
          const o = ac.createOscillator(); const g = ac.createGain();
          o.frequency.setValueAtTime(420, t + dt); o.frequency.linearRampToValueAtTime(360, t + dt + 0.4);
          g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.05, t + dt + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.45);
          o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.5);
        });
      });
    }
  } else if (type === 'mer') { // sous l'eau : un grondement doux, des bulles qui montent, parfois une baleine au loin
    const g = ac.createGain();
    loopSource(ac, ch, 'brown').connect(filter(ac, 'lowpass', 300)).connect(g).connect(out);
    lfo(ac, ch, 0.07, 0.3, g.gain, 0.8);
    every(ch, 700, 2600, () => {
      const t = ac.currentTime, f0 = 300 + Math.random() * 500;
      const o = ac.createOscillator(); const bg = ac.createGain();
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.2, t + 0.08);
      bg.gain.setValueAtTime(0.03, t); bg.gain.exponentialRampToValueAtTime(0.0005, t + 0.1);
      o.connect(bg); bg.connect(out); o.start(t); o.stop(t + 0.12);
    });
    every(ch, 14000, 26000, () => {
      const t = ac.currentTime, o = ac.createOscillator(), bg = ac.createGain();
      o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(320, t + 1.4); o.frequency.linearRampToValueAtTime(140, t + 3);
      bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.03, t + 0.6); bg.gain.linearRampToValueAtTime(0, t + 3);
      o.connect(filter(ac, 'lowpass', 600)).connect(bg).connect(out); o.start(t); o.stop(t + 3.1);
    });
  } else if (type === 'savane' || type === 'ferme' || type === 'montagne' || type === 'neige') {
    // Soirs dehors : un souffle d'air, et ce qui fait la couleur de chaque endroit.
    const lg = ac.createGain(); lg.gain.value = type === 'neige' ? 0.55 : 0.35;
    const f = filter(ac, 'bandpass', type === 'neige' ? 700 : 450, 0.6);
    loopSource(ac, ch, 'pink').connect(f).connect(lg).connect(out);
    lfo(ac, ch, 0.05, 160, f.frequency, type === 'neige' ? 700 : 450);
    if (type === 'savane') { // insectes chauds, oiseau du soir lointain
      every(ch, 300, 900, () => { const t = ac.currentTime; for (let i = 0; i < 4; i++) blip(ac, out, 3600 + Math.random() * 300, t + i * 0.035, 0.03, 0.012); });
      every(ch, 7000, 13000, () => { const t = ac.currentTime; [0, 0.3].forEach((dt) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(1400, t + dt); o.frequency.exponentialRampToValueAtTime(900, t + dt + 0.25); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.025, t + dt + 0.03); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.28); o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.3); }); });
    } else if (type === 'ferme') { // grillons et, de temps en temps, une cloche de vache au loin
      every(ch, 1000, 2400, () => { const t = ac.currentTime, fr = 4300 + Math.random() * 400; for (let i = 0; i < 3; i++) blip(ac, out, fr, t + i * 0.06, 0.04, 0.02); });
      every(ch, 6000, 12000, () => { const t = ac.currentTime; blip(ac, out, 620, t, 1.2, 0.02, 'triangle'); blip(ac, out, 940, t, 0.8, 0.01); });
    } else if (type === 'montagne') { // cloches lointaines dans l'alpage
      every(ch, 2500, 6000, () => { const t = ac.currentTime, f0 = 520 + Math.random() * 260; blip(ac, out, f0, t, 1.4, 0.018, 'triangle'); blip(ac, out, f0 * 1.51, t, 0.9, 0.008); });
    }
  } else if (type === 'berceuse' || type === 'melodie') {
    // Musique pour dormir : notes douces façon célesta, sur une note grave tenue.
    const drone = ac.createOscillator(); const dg = ac.createGain();
    drone.type = 'sine'; drone.frequency.value = 130.81; dg.gain.value = 0.05;
    drone.connect(dg); dg.connect(out); drone.start(); ch.nodes.push(drone);
    lfo(ac, ch, 0.1, 0.02, dg.gain, 0.05);
    const lp = filter(ac, 'lowpass', 2400); lp.connect(out);
    const bell = (f, t, len) => { blip(ac, lp, f, t, len, 0.11, 'triangle'); blip(ac, lp, f * 2, t, len * 0.6, 0.025); };
    if (type === 'berceuse') {
      // Berceuse de Brahms (1868, domaine public), en do majeur, très lente.
      const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25 };
      const M = 'E4 .5,E4 .5,G4 2,E4 .5,E4 .5,G4 2,E4 .5,G4 .5,C5 1,B4 1.5,A4 .5,A4 1,G4 2,D4 .5,E4 .5,F4 1,D4 1,D4 .5,E4 .5,F4 2,D4 .5,F4 .5,B4 .5,A4 .5,G4 1,B4 1,C5 2,C4 .5,C4 .5,C5 2,A4 .5,F4 .5,G4 2,E4 .5,C4 .5,F4 1,G4 1,A4 1,G4 2,C4 .5,C4 .5,C5 2,A4 .5,F4 .5,G4 2,E4 .5,C4 .5,F4 1,E4 1,D4 1,C4 3'
        .split(',').map((x) => { const [n, d] = x.split(' '); return [N[n], Number(d)]; });
      const beat = 0.62;
      const play = () => {
        if (!ch.alive) return;
        let t = ac.currentTime + 0.2;
        M.forEach(([f, d]) => { bell(f, t, Math.max(1.4, d * beat * 1.6)); t += d * beat; });
        const tm = setTimeout(play, (t - ac.currentTime + 4) * 1000); // une pause, puis on recommence
        ch.nodes.push({ stop: () => clearTimeout(tm), disconnect() {} });
      };
      play();
    } else {
      // Mélodie douce originale : promenade lente sur une gamme pentatonique (jamais de fausse note).
      const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
      let i = 3;
      every(ch, 1100, 1900, () => {
        i = Math.max(0, Math.min(scale.length - 1, i + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
        bell(scale[i], ac.currentTime, 2.2);
        if (Math.random() < 0.25) bell(scale[Math.max(0, i - 2)] / 2, ac.currentTime + 0.05, 2.6);
      });
    }
  } else if (type === 'ventre') {
    // Ventre de maman : souffle grave qui pulse doucement, avec des battements lointains.
    const g = ac.createGain();
    loopSource(ac, ch, 'brown').connect(filter(ac, 'lowpass', 200)).connect(g).connect(out);
    lfo(ac, ch, 1.05, 0.35, g.gain, 0.75);
    const hb = ac.createGain(); hb.gain.value = 0; hb.connect(out);
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 48; o.connect(hb); o.start(); ch.nodes.push(o);
    every(ch, 950, 950, () => {
      const t = ac.currentTime + 0.05;
      [0, 0.3].forEach((dt, k) => { hb.gain.setValueAtTime(0, t + dt); hb.gain.linearRampToValueAtTime(k ? 0.35 : 0.5, t + dt + 0.04); hb.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.25); });
    });
  } else if (type === 'boite') { // boîte à musique : notes pentatoniques lentes
    const notes = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
    every(ch, 650, 1300, () => {
      const t = ac.currentTime;
      blip(ac, out, notes[Math.floor(Math.random() * notes.length)], t, 1.6, 0.07, 'triangle');
    });
  }
}

function stopChannel(ch, fadeSec) {
  if (!ch) return;
  ch.alive = false;
  const ac = audioContext();
  const end = () => { ch.nodes.forEach((n) => { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); try { ch.out.disconnect(); } catch (e) {} };
  if (!fadeSec) return end();
  ch.out.gain.cancelScheduledValues(ac.currentTime);
  ch.out.gain.setValueAtTime(ch.out.gain.value, ac.currentTime);
  ch.out.gain.linearRampToValueAtTime(0, ac.currentTime + fadeSec);
  setTimeout(end, fadeSec * 1000 + 100);
}

// ---------- Ambiance du soir ----------
let amb = null;
let stopTimer = null;

/**
 * Lance une ambiance.
 * @param {object} s réglages son { type, vol, cap, dur, fade }
 */
export function startAmbience(s) {
  stopAmbience(true);
  if (!s || s.type === 'aucun') return;
  const ac = audioContext();
  amb = channel(ac, Math.min(s.vol, s.cap) / 100 * 0.7);
  build(s.type, ac, amb);
  if (s.dur > 0) stopTimer = setTimeout(() => stopAmbience(false, s.fade ? 180 : 2), s.dur * 60000);
}

export function setAmbienceVolume(s) {
  if (!amb) return;
  const ac = audioContext();
  amb.out.gain.linearRampToValueAtTime(Math.min(s.vol, s.cap) / 100 * 0.7, ac.currentTime + 0.3);
}

export function stopAmbience(immediate = false, fadeSec = 3) {
  clearTimeout(stopTimer); stopTimer = null;
  const ch = amb; amb = null;
  stopChannel(ch, immediate ? 0 : fadeSec);
}

export function ambiencePlaying() { return !!amb; }

// ---------- Ambiance d'une histoire (sous la voix) ----------
let bed = null;
let bedMuted = false; // coupée par un parent : reste coupée pour les histoires suivantes de la soirée
export function setBedMuted(v) { bedMuted = !!v; }
// Mixage automatique, pour toutes les histoires (même déjà enregistrées) :
// - la voix est remise au même niveau à la lecture (voice.js, VOICE_REF) ;
// - l'ambiance est réglée d'après son propre niveau mesuré : 16 dB sous la voix entre les pages,
//   30 dB sous la voix pendant qu'on parle ;
// - pendant la voix, l'ambiance est aussi creusée dans les fréquences de la parole (−9 dB vers 1,5 kHz) :
//   elle reste présente sans jamais couvrir les mots.
const VOICE_REF = 0.13;
const BETWEEN = Math.pow(10, -16 / 20), UNDER = Math.pow(10, -14 / 20); // entre les pages ; écart en plus sous la voix
let bedLevel = 0, bedDucked = false;
export function startBed(type, cap = 40, fadeIn = 3) {
  stopBed(bed ? 2.5 : 0); // en cours d'histoire : fondu enchaîné vers le nouveau décor
  if (!type || bedMuted) return;
  const ac = audioContext();
  const f = fileBufs['amb-' + type], capF = Math.min(cap, 40) / 40;
  bedLevel = f ? Math.min(0.6, (VOICE_REF * BETWEEN) / f.rms) * capF : Math.min(cap, 40) / 100 * 0.45;
  bed = channel(ac, bedDucked ? bedLevel * UNDER : bedLevel, fadeIn, storyOut());
  // Creux dans la bande de la parole (inactif entre les pages).
  try {
    const dip = ac.createBiquadFilter(); dip.type = 'peaking'; dip.frequency.value = 1500; dip.Q.value = 0.7; dip.gain.value = bedDucked ? -9 : 0;
    bed.out.disconnect(); bed.out.connect(dip); dip.connect(storyOut());
    bed.dip = dip; bed.nodes.push({ stop() {}, disconnect() { try { dip.disconnect(); } catch (e) { /* rien */ } } });
  } catch (e) { /* sans creux */ }
  build(type, ac, bed);
}
/** Baisse et creuse l'ambiance pendant que la voix parle (on), la remonte entre les pages (off). */
export function duckBed(on) {
  bedDucked = !!on;
  if (!bed) return;
  const ac = audioContext(), g = bed.out.gain, t = ac.currentTime, dur = on ? 0.5 : 1.8;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(on ? bedLevel * UNDER : bedLevel, t + dur);
  if (bed.dip) { const d = bed.dip.gain; d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(on ? -9 : 0, t + dur); }
}
/** L'ambiance de l'histoire tourne avec le son fabriqué alors que le vrai fichier est maintenant prêt. */
export function bedCanUpgrade(type) { return !!bed && bed.type === type && !bed.file && !!fileBufs['amb-' + type]; }
export function stopBed(fadeSec = 3) { const ch = bed; bed = null; stopChannel(ch, fadeSec); }
export function bedPlaying() { return !!bed; }

// ---------- Petits sons ----------
// Petit carillon doux (réveil ou passage d'un moment), désactivable.
export function chime() {
  const ac = audioContext();
  [523.25, 659.25, 783.99].forEach((f, i) => blip(ac, ac.destination, f, ac.currentTime + i * 0.25, 1.6, 0.08));
}

// Petit « pop » court, au toucher de l'animal (une note qui monte, sans bruit fort).
export function pop() {
  const ac = audioContext();
  const o = ac.createOscillator(); const g = ac.createGain();
  o.type = 'sine';
  const t = ac.currentTime;
  o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.16);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.25);
}

// Petite fanfare joyeuse pour « C'est fait ! » (douce, pas de son fort).
export function fanfare() {
  const ac = audioContext(), t = ac.currentTime;
  [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.4]].forEach(([f, dt]) => blip(ac, ac.destination, f, t + dt, dt === 0.4 ? 1.2 : 0.35, 0.09, 'triangle'));
}

// ---------- Habillage des histoires : générique, bruitages, fin musicale ----------
// Tout est généré ici (aucun fichier), très doux, et passe par un gain plafonné par le réglage du parent.
const FX_LEVEL = 0.55;
function fxOut(ac, cap) {
  const g = ac.createGain();
  g.gain.value = FX_LEVEL * Math.min(cap || 40, 60) / 60;
  g.connect(storyOut());
  return g;
}
const N = { C4: 261.63, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51 };
// Une note « célesta » : triangle + harmonique douce, filtrée.
function celesta(ac, out, f, t, len, vol = 0.12) {
  blip(ac, out, f, t, len, vol, 'triangle');
  blip(ac, out, f * 2, t, len * 0.5, vol * 0.22);
}
// Nappe très douce (deux sinus, attaque lente).
function pad(ac, out, freqs, t, len, vol = 0.04) {
  freqs.forEach((f) => {
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.35);
    g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.1);
  });
}
function noiseBurst(ac, out, t, dur, vol, ftype, freq, q, kind = 'white') {
  const s = ac.createBufferSource(); s.buffer = noiseBuffer(ac, kind);
  const f = filter(ac, ftype, freq, q); const g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
  return f;
}

/** Générique Lunoo : toujours le même petit motif, que l'enfant apprend à reconnaître. Renvoie sa durée (s). */
export function jingle(cap) {
  const ac0 = audioContext();
  if (fileBufs.generique) { playFile(ac0, 'generique', fxOut(ac0, cap)); return fileBufs.generique.duration; }
  const ac = ac0, out = fxOut(ac, cap), lp = filter(ac, 'lowpass', 3200);
  lp.connect(out);
  const t = ac.currentTime + 0.05;
  pad(ac, lp, [N.C4, N.G4], t, 4.2, 0.035);
  [['E5', 0], ['G5', 0.32], ['C6', 0.64], ['B5', 1.1], ['G5', 1.42], ['A5', 1.74], ['G5', 2.3]].forEach(([n, dt], i, a) => celesta(ac, lp, N[n], t + dt, i === a.length - 1 ? 2.4 : 1.4));
  return 4.2;
}

/** Fin musicale : une petite descente qui s'efface, pour dire « l'histoire est finie, on dort ». Renvoie sa durée (s). */
export function outro(cap) {
  const ac0 = audioContext();
  if (fileBufs.fin) { playFile(ac0, 'fin', fxOut(ac0, cap)); return fileBufs.fin.duration; }
  const ac = ac0, out = fxOut(ac, cap), lp = filter(ac, 'lowpass', 2600);
  lp.connect(out);
  const t = ac.currentTime + 0.05;
  pad(ac, lp, [N.C4, N.E4], t, 6.5, 0.03);
  [['G5', 0], ['E5', 0.6], ['D5', 1.2], ['C5', 1.8], ['E5', 2.8], ['C5', 3.6]].forEach(([n, dt], i) => celesta(ac, lp, N[n], t + dt, 2.2, 0.1 - i * 0.008));
  return 6.5;
}

/** Bruitage ponctuel au début d'une page. Renvoie sa durée (s), 0 si inconnu. */
export function storyFx(name, cap) {
  const ac = audioContext(), out = fxOut(ac, cap), t = ac.currentTime + 0.05;
  if (fileBufs['fx-' + name]) { playFile(ac, 'fx-' + name, out); return Math.min(fileBufs['fx-' + name].duration, 6); }
  switch (name) {
    case 'hibou': // hou… hou-ou
      [[0, 0.45], [0.7, 0.25], [1.0, 0.6]].forEach(([dt, len]) => {
        const o = ac.createOscillator(); const g = ac.createGain(); const lp = filter(ac, 'lowpass', 900);
        o.frequency.setValueAtTime(440, t + dt); o.frequency.linearRampToValueAtTime(370, t + dt + len);
        g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.16, t + dt + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dt + len + 0.1);
        o.connect(lp).connect(g).connect(out); o.start(t + dt); o.stop(t + dt + len + 0.2);
      });
      return 1.8;
    case 'cloche': // clochette magique
      [0, 0.45].forEach((dt) => { blip(ac, out, 1568, t + dt, 1.6, 0.07); blip(ac, out, 2349, t + dt, 1.1, 0.03); blip(ac, out, 3136, t + dt, 0.6, 0.015); });
      return 1.8;
    case 'harpe': { // glissando qui monte
      const sc = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6, N.D6, N.E6];
      sc.forEach((f, i) => celesta(ac, out, f, t + i * 0.09, 1.4, 0.07));
      return 1.6;
    }
    case 'etoile': // scintillement qui descend
      for (let i = 0; i < 9; i++) blip(ac, out, 3200 - i * 170 + Math.random() * 120, t + i * 0.07, 0.5, 0.035);
      return 1.1;
    case 'vent': { // une rafale douce
      const f = noiseBurst(ac, out, t, 2.6, 0.5, 'bandpass', 350, 1.2, 'pink');
      f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + 1.2); f.frequency.linearRampToValueAtTime(320, t + 2.6);
      return 2.2;
    }
    case 'vague': { // une vague qui monte et se retire
      const s = ac.createBufferSource(); s.buffer = noiseBuffer(ac, 'pink');
      const f = filter(ac, 'lowpass', 400); const g = ac.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 2.8);
      f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1400, t + 1.1); f.frequency.linearRampToValueAtTime(350, t + 2.8);
      s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 2.9);
      return 2.4;
    }
    case 'plouf': { // bloup + éclaboussure
      const o = ac.createOscillator(); const g = ac.createGain();
      o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.22);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35);
      noiseBurst(ac, out, t + 0.02, 0.45, 0.12, 'highpass', 2500);
      return 0.9;
    }
    case 'goutte': // plic… ploc
      [[0, 1400], [0.35, 1100], [0.9, 1500]].forEach(([dt, f]) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.frequency.setValueAtTime(f * 0.6, t + dt); o.frequency.exponentialRampToValueAtTime(f, t + dt + 0.05);
        g.gain.setValueAtTime(0.1, t + dt); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.12);
        o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.15);
      });
      return 1.2;
    case 'bulles':
      for (let i = 0; i < 7; i++) {
        const dt = i * 0.13 + Math.random() * 0.06, f0 = 280 + Math.random() * 300;
        const o = ac.createOscillator(); const g = ac.createGain();
        o.frequency.setValueAtTime(f0, t + dt); o.frequency.exponentialRampToValueAtTime(f0 * 2.6, t + dt + 0.07);
        g.gain.setValueAtTime(0.08, t + dt); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.09);
        o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.1);
      }
      return 1.2;
    case 'pas': // pas feutrés dans la mousse
      for (let i = 0; i < 4; i++) noiseBurst(ac, out, t + i * 0.42, 0.12, 0.35, 'lowpass', 380, 0, 'brown');
      return 1.8;
    case 'toc': // toc, toc, toc
      for (let i = 0; i < 3; i++) {
        const tt = t + i * 0.28;
        blip(ac, out, 190, tt, 0.12, 0.22);
        noiseBurst(ac, out, tt, 0.05, 0.15, 'bandpass', 1200, 2);
      }
      return 1.1;
    case 'oiseau': // trois petits cuicui
      [0, 0.22, 0.6].forEach((dt) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.frequency.setValueAtTime(2600, t + dt); o.frequency.exponentialRampToValueAtTime(4100, t + dt + 0.09);
        g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.05, t + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.12);
        o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.15);
      });
      return 1.0;
    case 'grenouille': // coâ… coâ
      [0, 0.55].forEach((dt) => {
        const o = ac.createOscillator(); const am = ac.createOscillator(); const amg = ac.createGain(); const g = ac.createGain();
        const bp = filter(ac, 'bandpass', 650, 3);
        o.type = 'sawtooth'; o.frequency.setValueAtTime(120, t + dt); o.frequency.linearRampToValueAtTime(95, t + dt + 0.3);
        am.frequency.value = 28; amg.gain.value = 0.5; am.connect(amg); amg.connect(g.gain);
        g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.25, t + dt + 0.04); g.gain.linearRampToValueAtTime(0, t + dt + 0.32);
        o.connect(bp).connect(g).connect(out); o.start(t + dt); am.start(t + dt); o.stop(t + dt + 0.35); am.stop(t + dt + 0.35);
      });
      return 1.1;
    case 'train': // tuuut… tuuut
      [[0, 0.5], [0.75, 0.9]].forEach(([dt, len]) => {
        [587.33, 739.99].forEach((f) => {
          const o = ac.createOscillator(); const g = ac.createGain(); const v = ac.createOscillator(); const vg = ac.createGain();
          o.frequency.value = f; v.frequency.value = 5; vg.gain.value = 4; v.connect(vg); vg.connect(o.frequency);
          g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.05, t + dt + 0.08); g.gain.linearRampToValueAtTime(0, t + dt + len);
          o.connect(g); g.connect(out); o.start(t + dt); v.start(t + dt); o.stop(t + dt + len + 0.05); v.stop(t + dt + len + 0.05);
        });
        noiseBurst(ac, out, t + dt, len, 0.05, 'bandpass', 1800, 1);
      });
      return 1.9;
    case 'baleine': { // un long chant qui monte et redescend
      const o = ac.createOscillator(), g = ac.createGain(), lp = filter(ac, 'lowpass', 900);
      o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.linearRampToValueAtTime(420, t + 1.1); o.frequency.linearRampToValueAtTime(260, t + 2.4);
      const v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = 6; vg.gain.value = 8; v.connect(vg); vg.connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14, t + 0.4); g.gain.linearRampToValueAtTime(0, t + 2.5);
      o.connect(lp).connect(g).connect(out); o.start(t); v.start(t); o.stop(t + 2.6); v.stop(t + 2.6);
      return 2.4;
    }
    case 'mouette':
      [0, 0.35, 0.62].forEach((dt) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(1500, t + dt); o.frequency.exponentialRampToValueAtTime(950, t + dt + 0.22);
        g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.05, t + dt + 0.03); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.25);
        o.connect(filter(ac, 'bandpass', 1200, 2)).connect(g).connect(out); o.type = 'sawtooth'; o.start(t + dt); o.stop(t + dt + 0.3);
      });
      return 1.1;
    case 'clapotis': // l'eau contre la coque ou les rochers
      for (let i = 0; i < 5; i++) noiseBurst(ac, out, t + i * 0.32 + Math.random() * 0.1, 0.25, 0.18, 'bandpass', 700 + Math.random() * 500, 1.5, 'pink');
      return 1.8;
    case 'meuh': { // un meuh tout doux, au loin
      const o = ac.createOscillator(), g = ac.createGain(), lp = filter(ac, 'lowpass', 700);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(175, t + 0.4); o.frequency.linearRampToValueAtTime(120, t + 1.3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.25); g.gain.linearRampToValueAtTime(0, t + 1.4);
      o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + 1.5);
      return 1.6;
    }
    case 'cloches': // cloches des vaches ou des chèvres
      for (let i = 0; i < 5; i++) { const tt = t + i * 0.28 + Math.random() * 0.12, f0 = 560 + Math.random() * 220; blip(ac, out, f0, tt, 0.9, 0.05, 'triangle'); blip(ac, out, f0 * 1.51, tt, 0.6, 0.02); }
      return 1.9;
    case 'tambour': // tambour doux, comme un cœur qui bat lentement
      [0, 0.45, 0.68, 1.3, 1.75, 1.98].forEach((dt, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(i % 3 === 0 ? 120 : 180, t + dt); o.frequency.exponentialRampToValueAtTime(70, t + dt + 0.25);
        g.gain.setValueAtTime(0.25, t + dt); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.3);
        o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.32);
      });
      return 2.4;
    case 'elephant': { // un petit barrissement, joyeux et pas trop fort
      const o = ac.createOscillator(), g = ac.createGain(), bp = filter(ac, 'bandpass', 900, 1.2);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(380, t); o.frequency.linearRampToValueAtTime(620, t + 0.25); o.frequency.linearRampToValueAtTime(540, t + 0.7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.06); g.gain.linearRampToValueAtTime(0, t + 0.8);
      o.connect(bp).connect(g).connect(out); o.start(t); o.stop(t + 0.85);
      return 1.1;
    }
    case 'sifflet': // le sifflement de la marmotte (de loin)
      [0, 0.5].forEach((dt) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(2300, t + dt); o.frequency.linearRampToValueAtTime(2700, t + dt + 0.15); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.04, t + dt + 0.02); g.gain.linearRampToValueAtTime(0, t + dt + 0.25); o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.3); });
      return 1.0;
    case 'sabots': // clip-clop
      for (let i = 0; i < 6; i++) { const tt = t + i * 0.28 + (i % 2) * 0.05; blip(ac, out, i % 2 ? 900 : 760, tt, 0.06, 0.08, 'square'); noiseBurst(ac, out, tt, 0.04, 0.08, 'bandpass', 2000, 2); }
      return 1.9;
    case 'poussins': // cui-cui de poussins
      for (let i = 0; i < 6; i++) { const tt = t + i * 0.16 + Math.random() * 0.08, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(3000, tt); o.frequency.exponentialRampToValueAtTime(3800, tt + 0.06); g.gain.setValueAtTime(0.03, tt); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.08); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.1); }
      return 1.2;
    case 'neige': // pas dans la neige : crrr, crrr
      for (let i = 0; i < 4; i++) noiseBurst(ac, out, t + i * 0.45, 0.22, 0.2, 'highpass', 2500, 0);
      return 1.9;
    case 'grillons':
      for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) blip(ac, out, 4300, t + k * 0.5 + i * 0.06, 0.04, 0.04);
      return 1.6;
    case 'crac': // crépitements de feu
      for (let i = 0; i < 9; i++) noiseBurst(ac, out, t + Math.random() * 1.1, 0.03 + Math.random() * 0.04, 0.3 + Math.random() * 0.3, 'highpass', 1500 + Math.random() * 2500);
      return 1.3;
    case 'tictac':
      for (let i = 0; i < 4; i++) blip(ac, out, i % 2 ? 1500 : 1900, t + i * 0.5, 0.05, 0.06, 'square');
      return 2.0;
    default:
      try { out.disconnect(); } catch (e) { /* rien */ }
      return 0;
  }
}
