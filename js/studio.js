// Studio voix : enregistrer une histoire page par page, avec la musique de l'histoire et ses bruitages.
// Pensé pour un proche qui ne connaît pas l'appli (même mamie) : un tutoriel court, un gros bouton rouge,
// un compte à rebours, la musique qui démarre avec vous, un gros bouton pour faire partir le bruitage
// quand on le décide, un son nettoyé automatiquement et un conseil après chaque page.
// On écoute le rendu final avant d'envoyer.
import { ctx, esc, go, save } from './ctx.js';
import { BUILTIN_STORIES, storyPage, ICONS } from './data.js';
import { icon, animalSVG } from './animal.js';
import { audio } from './store.js';
import { recKey, newVersion, sameVoice, removeVersion, playStory, bedAt } from './narrator.js';
import { audioContext, startBed, stopBed, duckBed, storyFx, preloadSounds, storySoundNames } from './sound.js';
import { masterTake, loadLame } from './master.js';
import { fxInfo, charactersOn, cuesFor, wordCount, coach } from './studio-help.js';
import { tokenize, fxWordIndex, alignTokens } from './align.js';
import { renderCard } from './cards.js';
import { toast, ask, confirmBox } from './ui.js';
import { isApple, remoteStudioDone } from './voix.js';

// st : { story, page, takes[], marks[] (repères par page), coach[], voice, stream, analyser, rec, chunks,
//        recording, paused, counting, busy, elapsed, segStart, tap (moment touché), info, raf, tutoDone }
let st = null;
let preview = null; // aperçu du rendu en cours { ctl, el }
const TUTO_KEY = 'lunoo-studio-tuto';
const BED_CAP = 40;
const REC_CAP = 22; // musique pendant l'enregistrement (avec des écouteurs, on l'entend très bien)

function pickMime() {
  // Sur Apple, le MP4 (AAC) ; ailleurs le WebM. La prise est ensuite convertie en MP3 par le mastering.
  const types = isApple() ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'] : ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];
  for (const t of types) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
  return '';
}
const canPause = () => !!(window.MediaRecorder && MediaRecorder.prototype && MediaRecorder.prototype.pause);
const tutoSeen = () => { try { return localStorage.getItem(TUTO_KEY) === '1'; } catch (e) { return false; } };
const setTutoSeen = () => { try { localStorage.setItem(TUTO_KEY, '1'); } catch (e) { /* rien */ } };

/** Les repères au format stocké : { page: [ {fx, t} ] }. */
function marksObj() {
  const out = {};
  (st.marks || []).forEach((l, k) => { if (l && l.length) out[k] = l; });
  return out;
}
/** Temps écoulé dans la prise en cours (ms), pauses déduites. */
const recTime = () => (st.elapsed || 0) + (st.recording && !st.paused ? Date.now() - st.segStart : 0);
const pageBed = () => bedAt(st.story, st.page);

// La page découpée en mots (pour le surlignage) et le mot qui déclenche son bruitage.
function pageInfo(i) {
  if (st.info && st.info.i === i) return st.info;
  const text = storyPage(st.story.pages[i], ctx.s.child);
  const tok = tokenize(text);
  const fx = st.story.fx && st.story.fx[i];
  st.info = { i, text, tok, fx: fx || null, wi: fx ? fxWordIndex(tok, text, fx) : -1 };
  return st.info;
}

function textHtml(text, i, cls) {
  const child = ctx.s.child;
  const name = esc(child.name);
  const hl = (t) => (name ? esc(t).split(name).join(`<mark class="m-name">${name}</mark>`) : esc(t));
  if (cls !== 'cur') return `<p class="${cls}">${hl(text)}</p>`;
  const P = pageInfo(i);
  // Petit repère dans le texte : « c'est ici, à peu près, que le bruitage va bien ».
  const icon = P.fx ? `<span class="fx-tag" aria-hidden="true">${fxInfo(P.fx).e}</span>` : '';
  const words = P.tok.tokens.map((tk, k) => `${hl(tk.t)}${k === P.wi ? ' ' + icon : ''}`);
  // Bruitage sans mot déclencheur : il ouvre la page, l'icône se met au début.
  return `<p class="${cls}" id="cur-text">${P.fx && P.wi < 0 ? icon + ' ' : ''}${words.join(' ')}</p>`;
}

// Gros bouton du bruitage, juste au-dessus du bouton rouge : facile à toucher du pouce, même sur un petit écran.
function fxButton(i) {
  const P = pageInfo(i);
  if (!P.fx) return '';
  const f = fxInfo(P.fx), word = P.wi >= 0 ? P.tok.tokens[P.wi].t.replace(/[.,;:!?…»«"]+$/g, '') : '';
  const placed = (st.recording ? st.tap != null : (st.marks[i] || []).length && st.takes[i]);
  const hint = st.recording
    ? (st.tap != null ? `✓ Placé à ${fmt(st.tap * 1000)} · touchez encore pour déplacer` : (word ? `Touchez en lisant « ${esc(word)} »` : 'Touchez quand vous voulez le bruitage'))
    : (st.takes[i] ? (placed ? 'Bruitage placé · touchez pour l’écouter' : 'Bruitage en début de page · touchez pour l’écouter') : 'Touchez pour l’écouter avant de lire');
  return `<button type="button" class="fx-big ${st.recording ? 'live' : ''} ${placed ? 'set' : ''}" data-act="studio-fx" ${st.counting || st.busy || st.paused ? 'disabled' : ''}>
    <span class="fx-e">${f.e}</span><span class="fx-t"><strong>${esc(f.label)}</strong><small>${hint}</small></span></button>`;
}

// Histoires « Apprendre » : la première image s'affiche au début de la page ; les suivantes, quand le conteur
// touche ce bouton en disant le mot (sinon elles défilent toutes seules pendant la page).
const pageCards = (i) => (st.story.cards && st.story.cards[i]) || [];
function imgButton(i) {
  const cards = pageCards(i);
  if (cards.length < 2) return '';
  const k = st.recording ? (st.imgNext || 1) : 1;
  const c = cards[k];
  const label = (x) => `${x.e || ''} ${x.t || x.letter || (x.kind === 'number' ? x.n : '')}`.trim();
  const hint = st.recording
    ? (c ? `Touchez en disant « ${esc(label(c))} » (${k + 1} sur ${cards.length})` : '✓ Toutes les images sont placées')
    : `Pendant la lecture, touchez à chaque nouvelle image (${cards.length - 1} à placer)`;
  return `<button type="button" class="fx-big img-big ${st.recording ? 'live' : ''} ${st.recording && !c ? 'set' : ''}" data-act="studio-img" ${st.counting || st.busy || st.paused || (st.recording && !c) ? 'disabled' : ''}>
    <span class="fx-e">🖼️</span><span class="fx-t"><strong>Image suivante</strong><small>${hint}</small></span></button>`;
}
function cardsStrip(i) {
  const cards = pageCards(i);
  if (!cards.length) return '';
  const hints = cards.filter((c) => c.hint && c.sub);
  return `<div class="studio-cards">${cards.map((c, k) => `<span class="sc-item ${st.recording && k < (st.imgNext || 1) ? 'shown' : ''}">${renderCard(c, 'small')}</span>`).join('')}</div>
    ${hints.length ? `<div class="chars">${hints.map((c) => `<span><b>${esc(c.sub)}</b> · se prononce « ${esc(c.hint)} »</span>`).join('')}</div>` : ''}`;
}

ctx.screens['p-studio'] = {
  render(p) {
    let story = BUILTIN_STORIES.find((s) => s.id === p.id);
    // Avec un lien d'invitation limité à certaines histoires, le proche ne peut enregistrer que celles-là.
    const only = ctx.remote && (ctx.remote.stories || []).filter((id) => BUILTIN_STORIES.some((x) => x.id === id));
    if (story && only && only.length && only.indexOf(story.id) < 0) story = null;
    if (!story) return '<div class="screen"></div>';
    if (!st || st.story.id !== story.id) st = { story, page: 0, takes: [], marks: [], coach: [], voice: ctx.remote ? ctx.remote.voice : '' };
    const child = ctx.s.child;
    const pages = story.pages.map((t) => storyPage(t, child)), i = st.page;
    const done = st.takes.filter(Boolean).length, all = done === pages.length;
    const cues = cuesFor(pages, i), chars = charactersOn(pages[i]);
    const tips = st.coach[i] || [];
    const fx = story.fx && story.fx[i];
    const status = st.busy ? 'Préparation du son…' : st.counting ? 'Prêt ?' : st.recording ? (st.paused ? 'En pause' : '● Enregistrement…') : (st.takes[i] ? 'Page enregistrée' : 'Prêt');
    return `<div class="screen studio">
      <div class="studio-top">
        <button type="button" class="round-btn dark" data-act="studio-close" aria-label="Fermer le studio">${icon(ICONS.close, 22)}</button>
        <div class="grow"><span class="studio-kicker">Studio voix</span><span class="studio-title">${esc(storyPage(story.title, child))}</span></div>
        <button type="button" class="pill" data-act="studio-voice">${icon(ICONS.user, 18)}Voix : ${esc(st.voice || 'à préciser')}</button>
        <button type="button" class="pill" data-act="studio-tuto" aria-label="Comment faire ?">?</button>
      </div>
      <div class="studio-main">
        <div class="pages" aria-label="Pages de l'histoire">
          <span class="muted-light small">${done} sur ${pages.length} faites</span>
          ${pages.map((_, k) => `<button type="button" class="page-btn ${k === i ? 'cur' : ''}" data-act="studio-page" data-v="${k}"><span>Page ${k + 1}</span><span class="${st.takes[k] ? 'ok' : ''}">${st.takes[k] ? '✓' : (k === i ? '●' : '—')}</span></button>`).join('')}
          <button type="button" class="btn studio-ghost sm" data-act="studio-preview" data-v="all" ${all ? '' : 'disabled'}>${icon(ICONS.play, 18)}Toute l’histoire</button>
        </div>
        <div class="prompter">
          ${cues.length ? `<div class="cues">${cues.map((c) => `<span class="cue">${esc(c)}</span>`).join('')}</div>` : ''}
          ${i > 0 ? textHtml(pages[i - 1], i - 1, 'prev') : ''}
          ${textHtml(pages[i], i, 'cur')}
          <div class="countdown" id="countdown" hidden></div>
          ${cardsStrip(i)}
          ${chars.length ? `<div class="chars">${chars.map((c) => `<span><b>${esc(c.name)}</b> · ${esc(c.tip)}</span>`).join('')}</div>` : ''}
        </div>
        <div class="vu" aria-label="Niveau du micro"><span class="muted-light tiny">Niveau</span><div class="vu-bars" id="vu">${Array.from({ length: 12 }, () => '<span></span>').join('')}</div></div>
      </div>
      <div class="studio-bottom">
        ${fxButton(i)}
        ${imgButton(i)}
        ${tips.length && !st.recording && !st.busy ? `<div class="coach">${tips.map((t) => `<span class="tip ${t.k}">${t.k === 'ok' ? '★ ' : ''}${esc(t.t)}</span>`).join('')}
            <span class="grow"></span>
            <button type="button" class="link-btn small light" data-act="studio-rec">Refaire la page</button></div>` : ''}
        <canvas id="wave" class="wave" height="54" aria-hidden="true"></canvas>
        <div class="transport">
          <span class="timer" id="timer">${fmt(recTime())}</span>
          <span class="rec-status ${st.recording && !st.paused ? 'live' : ''}" id="rec-status">${status}</span>
          <span class="grow"></span>
          <button type="button" class="btn studio-ghost" data-act="studio-preview" data-v="page" ${st.takes[i] && !st.recording && !st.busy ? '' : 'disabled'}>${icon(ICONS.play, 20)}<span class="lbl">Écouter</span></button>
          <button type="button" class="pause-btn" id="pause-btn" data-act="studio-pause" aria-label="${st.paused ? 'Reprendre' : 'Pause'}" ${st.recording && canPause() ? '' : 'hidden'}>${icon(st.paused ? ICONS.play : ICONS.pause, 26)}</button>
          <button type="button" class="rec-btn ${st.recording || st.counting ? 'on' : ''}" id="rec-btn" data-act="studio-rec" aria-label="${st.recording ? 'Arrêter' : 'Enregistrer'}" ${st.busy ? 'disabled' : ''}><span></span></button>
          ${i < pages.length - 1
            ? `<button type="button" class="btn primary" data-act="studio-next" ${st.takes[i] && !st.recording && !st.busy ? '' : 'disabled'}><span class="lbl">Page suivante</span><span class="lbl-s">Suivante</span></button>`
            : `<button type="button" class="btn primary" data-act="studio-save" ${all && !st.recording && !st.busy ? '' : 'disabled'}>${ctx.remote ? 'Envoyer' : 'Terminer'}</button>`}
        </div>
      </div>
    </div>`;
  },
  async mount() {
    if (!st) return;
    // Le mastering et les vrais sons se préparent en fond, pendant qu'on lit le tutoriel.
    loadLame();
    preloadSounds(storySoundNames(st.story), 8000);
    if (!st.tutoDone) {
      st.tutoDone = true;
      if (!tutoSeen()) openTuto(() => { if (!st.voice) ctx.actions['studio-voice'](); });
      else if (!st.voice) setTimeout(() => ctx.actions['studio-voice'](), 300);
    }
    if (!st.stream) {
      try {
        // Voix au naturel : sans annulation d'écho ni réduction de bruit du téléphone, qui hachaient la voix
        // dès que la musique de l'histoire jouait (elle reste très basse pendant l'enregistrement).
        st.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch (e) {
        toast('Autorisez le micro dans les réglages du navigateur pour enregistrer.');
        return;
      }
    }
    if (!st || !st.stream) return;
    if (!st.analyser) {
      const ac = audioContext();
      const src = ac.createMediaStreamSource(st.stream);
      st.analyser = ac.createAnalyser(); st.analyser.fftSize = 1024;
      // Préampli du micro : le téléphone n'ajuste plus le volume tout seul (ce réglage hachait la voix),
      // alors on remonte la voix ici (+12 dB), avec un compresseur doux qui évite la saturation.
      // C'est ce signal-là qu'on enregistre et que montre l'indicateur de niveau.
      try {
        const pre = ac.createGain(); pre.gain.value = 4;
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
        const dest = ac.createMediaStreamDestination();
        src.connect(pre); pre.connect(comp); comp.connect(dest); comp.connect(st.analyser);
        st.recStream = dest.stream;
      } catch (e) { src.connect(st.analyser); st.recStream = null; }
    }
    drawLoop();
  },
  unmount() { if (st) cancelAnimationFrame(st.raf); },
};

const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const levels = [];
function drawLoop() {
  const an = st && st.analyser; if (!an) return;
  cancelAnimationFrame(st.raf);
  const data = new Uint8Array(an.fftSize);
  const vu = document.querySelectorAll('#vu span');
  const cv = document.getElementById('wave');
  const timer = document.getElementById('timer');
  if (!cv) return;
  const g = cv.getContext('2d');
  cv.width = cv.clientWidth * (window.devicePixelRatio || 1);
  const loop = () => {
    if (!st || !document.getElementById('wave')) return;
    an.getByteTimeDomainData(data);
    let peak = 0; for (let k = 0; k < data.length; k++) peak = Math.max(peak, Math.abs(data[k] - 128) / 128);
    const lvl = Math.min(12, Math.round(peak * 24));
    vu.forEach((b, k) => { b.className = k < lvl ? (k > 9 ? 'r' : k > 7 ? 'y' : 'g') : ''; });
    if (st.recording && !st.paused) {
      levels.push(peak); timer.textContent = fmt(recTime());
    }
    const w = cv.width, h = cv.height, n = 120, bw = w / n;
    g.clearRect(0, 0, w, h);
    const recent = levels.slice(-n);
    recent.forEach((v, k) => {
      const bh = Math.max(3, v * h * 1.6);
      g.fillStyle = st.recording && k > recent.length - 8 ? '#F08A80' : '#8C84D9';
      g.fillRect(k * bw + 1, (h - bh) / 2, bw - 2, Math.min(h, bh));
    });
    st.raf = requestAnimationFrame(loop);
  };
  loop();
}

const redraw = () => { if (st) go('p-studio', { id: st.story.id }); };

// ---------- Enregistrement : compte à rebours, musique, pause, arrêt ----------

ctx.actions['studio-rec'] = () => {
  if (!st || st.busy) return;
  if (st.counting) { // second appui pendant le compte à rebours : on annule
    clearTimeout(st.countTimer); st.counting = false; stopBed(0.6); redraw(); return;
  }
  if (st.recording) { st.rec.stop(); return; }
  if (!st.stream) { toast('Le micro n’est pas disponible : autorisez-le dans les réglages du navigateur.'); return; }
  if (!window.MediaRecorder) { toast('Cet appareil ne peut pas enregistrer : utilisez plutôt un téléphone récent.'); return; }
  stopPreview();
  st.coach[st.page] = null; st.tap = null; st.imgTaps = []; st.imgNext = 1;
  const box = document.querySelector('.prompter'); if (box) box.scrollTop = 0;
  // La musique de l'histoire démarre avec le compte à rebours, puis s'efface sous la voix.
  try { duckBed(false); startBed(pageBed(), BED_CAP, 1.2); } catch (e) { /* sans musique */ }
  st.counting = true;
  redraw();
  let n = 3;
  const tick = () => {
    const el = document.getElementById('countdown');
    if (!st || !st.counting) return;
    if (n === 0) { if (el) el.hidden = true; startRecorder(); return; }
    if (el) { el.hidden = false; el.textContent = n; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    n -= 1; st.countTimer = setTimeout(tick, 900);
  };
  tick();
};

function startRecorder() {
  st.counting = false;
  levels.length = 0;
  const mime = pickMime();
  const opts = mime ? { mimeType: mime, audioBitsPerSecond: 128000 } : { audioBitsPerSecond: 128000 };
  try { st.rec = new MediaRecorder(st.recStream || st.stream, opts); } catch (e) { st.rec = new MediaRecorder(st.stream, opts); }
  st.chunks = [];
  st.rec.ondataavailable = (e) => { if (e.data.size) st.chunks.push(e.data); };
  st.rec.onstop = onStop;
  st.rec.start();
  st.recording = true; st.paused = false; st.elapsed = 0; st.segStart = Date.now();
  st.tap = null;
  duckBed(true);
  // Pendant l'enregistrement, la musique reste très basse : elle ne doit pas passer dans le micro.
  try { startBed(pageBed(), REC_CAP, 0.6); duckBed(true); } catch (e) { /* rien */ }
  redraw();
}

ctx.actions['studio-pause'] = () => {
  if (!st || !st.recording || !canPause()) return;
  if (!st.paused) {
    st.rec.pause(); st.elapsed = recTime(); st.paused = true;
    stopBed(0.6); // la musique s'arrête avec vous…
  } else {
    st.rec.resume(); st.paused = false; st.segStart = Date.now();
    try { duckBed(true); startBed(pageBed(), REC_CAP, 0.8); } catch (e) { /* rien */ } // …et repart avec vous
  }
  redraw();
};

async function onStop() {
  const page = st.page, raw = new Blob(st.chunks, { type: (st.rec && st.rec.mimeType) || 'audio/webm' });
  const P = pageInfo(page), tap = st.tap, imgs = (st.imgTaps || []).slice();
  st.elapsed = recTime(); st.recording = false; st.paused = false;
  stopBed(1.5); duckBed(false);
  st.busy = true; redraw();
  const words = wordCount(storyPage(st.story.pages[page], ctx.s.child));
  try {
    // Mastering : silences coupés, voix nettoyée, volume régulier, MP3 léger. Les repères suivent la coupe.
    const m = await masterTake(raw);
    if (!st) return;
    // Sécurité : si le préampli n'a rien transmis (prise muette), on repasse au micro direct.
    if (st.recStream && m.info && m.info.rms < 0.0004 && m.info.peak < 0.002) {
      st.recStream = null; st.busy = false; st.takes[page] = null;
      toast('Le micro n’a rien enregistré : réessayez, ça va marcher.');
      redraw(); return;
    }
    st.takes[page] = m.blob;
    st.marks[page] = autoMarks(P, m, tap).concat(imgs.map((x) => ({ img: x.img, t: Math.max(0, Math.round((x.t - m.trim) * 100) / 100) })));
    st.coach[page] = coach(m.info, words);
  } catch (e) {
    if (!st) return;
    st.takes[page] = raw; st.coach[page] = null;
    st.marks[page] = (tap != null && P.fx ? [{ fx: P.fx, t: tap }] : []).concat(imgs);
  }
  st.busy = false;
  redraw();
}

/**
 * Le bruitage part au moment où le conteur a touché le bouton (recalé sur la voix nettoyée, dont le début est coupé).
 * S'il n'a pas touché : on retrouve dans la prise le moment où le mot a été lu (pauses calées sur les phrases) ;
 * à défaut, pas de repère et le bruitage ouvrira la page.
 */
function autoMarks(P, m, tap) {
  if (!P.fx) return [];
  let t = tap;
  if (t == null && P.wi >= 0) {
    try { const times = alignTokens(P.tok, m.frames, m.info); if (times && isFinite(times[P.wi])) t = times[P.wi]; } catch (e) { t = null; }
  }
  if (t == null) return [];
  return [{ fx: P.fx, t: Math.max(0, Math.round((t - m.trim) * 100) / 100) }];
}

// Le gros bouton du bruitage : pendant l'enregistrement, il fait partir le son et retient le moment
// (on peut retoucher pour le déplacer) ; sinon, il fait écouter le bruitage.
ctx.actions['studio-fx'] = (b) => {
  if (!st || st.counting || st.busy) return;
  const P = pageInfo(st.page);
  if (!P.fx) return;
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  if (st.recording && !st.paused) {
    st.tap = recTime() / 1000;
    try { storyFx(P.fx, 14); } catch (e) { /* rien */ } // discret : avec des écouteurs, on l'entend parfaitement
    b.classList.add('set');
    const s2 = b.querySelector('small'); if (s2) s2.textContent = `✓ Placé à ${fmt(st.tap * 1000)} · touchez encore pour déplacer`;
    return;
  }
  if (st.recording) return;
  try { storyFx(P.fx, BED_CAP); } catch (e) { /* rien */ }
};

ctx.actions['studio-img'] = (b) => {
  if (!st || !st.recording || st.paused) return;
  const cards = pageCards(st.page), k = st.imgNext || 1;
  if (k >= cards.length) return;
  st.imgTaps = (st.imgTaps || []).concat([{ img: k, t: recTime() / 1000 }]);
  st.imgNext = k + 1;
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  const strip = document.querySelectorAll('.studio-cards .sc-item');
  if (strip[k]) strip[k].classList.add('shown');
  const next = cards[k + 1], s2 = b.querySelector('small');
  const label = (x) => `${x.e || ''} ${x.t || x.letter || (x.kind === 'number' ? x.n : '')}`.trim();
  if (s2) s2.textContent = next ? `Touchez en disant « ${label(next)} » (${k + 2} sur ${cards.length})` : '✓ Toutes les images sont placées';
  if (!next) { b.classList.add('set'); b.disabled = true; }
};

// ---------- Aperçu : la page (ou toute l'histoire) comme l'enfant l'entendra ----------

ctx.actions['studio-preview'] = (b) => {
  if (!st || st.recording || st.busy) return;
  const allStory = b.dataset.v === 'all';
  const from = allStory ? 0 : st.page;
  const item = {
    kind: 'builtin', storyId: st.story.id, amb: st.story.amb || null, ambs: st.story.ambs || null, fx: st.story.fx || null,
    cards: st.story.cards || null, marks: marksObj(), pageCount: st.story.pages.length, getBlob: (k) => st && st.takes[k],
    from, to: allStory ? st.story.pages.length : from + 1, bare: !allStory,
  };
  openPreview(item, allStory);
};

function openPreview(item, allStory) {
  stopPreview();
  const story = st.story, child = ctx.s.child;
  const el = document.createElement('div');
  el.className = 'studio-preview';
  el.innerHTML = `<div class="sp-card">
    <span class="studio-kicker">${allStory ? 'Toute l’histoire' : `Page ${item.from + 1}`} · comme ${esc(child.name || 'l’enfant')} l’entendra</span>
    <div class="sp-art ${story.cards ? 'learn' : ''}" style="background:${story.cards ? '#fff' : esc(story.bg || '#2E2850')}"><div id="sp-stage">${animalSVG(story.animal || 'hibou', { size: 220, cls: 'breathe' })}</div><div class="sp-fx" id="sp-fx"></div></div>
    <p class="sp-text" id="sp-text"></p>
    <div class="sp-bar"><span id="sp-bar"></span></div>
    <div class="row gap center">
      <button type="button" class="btn studio-ghost" data-act="studio-preview-toggle" id="sp-toggle">${icon(ICONS.pause, 20)}Pause</button>
      <button type="button" class="btn primary" data-act="studio-preview-close" id="sp-close">Fermer</button>
    </div>
  </div>`;
  document.body.appendChild(el);
  const textEl = el.querySelector('#sp-text'), bar = el.querySelector('#sp-bar'), fxEl = el.querySelector('#sp-fx');
  const showPage = (k) => { textEl.textContent = storyPage(story.pages[k] || '', child); };
  showPage(item.from);
  preview = { el, ctl: null };
  playStory(item, ctx.s.sound ? ctx.s : { sound: { cap: BED_CAP } }, {
    onProgress: (f, page) => { if (page) showPage(page - 1); if (allStory) bar.style.width = Math.round(f * 100) + '%'; },
    onTime: (f) => { if (!allStory) bar.style.width = Math.round(f * 100) + '%'; },
    onCard: (page, k) => { const c = story.cards && story.cards[page] && story.cards[page][k]; const sg = el.querySelector('#sp-stage'); if (c && sg) sg.innerHTML = renderCard(c, 'big'); },
    onFx: (name) => {
      const info = fxInfo(name), pop = document.createElement('span');
      pop.className = 'sp-pop'; pop.innerHTML = `${info.e}<i>${esc(info.label)}</i>`;
      fxEl.appendChild(pop); setTimeout(() => pop.remove(), 2600);
    },
    onEnd: () => {
      bar.style.width = '100%';
      const t = el.querySelector('#sp-toggle'); if (t) t.hidden = true;
      const c = el.querySelector('#sp-close');
      if (c && !allStory && st && st.page < st.story.pages.length - 1 && st.takes[st.page]) { c.textContent = 'Page suivante'; c.dataset.act = 'studio-preview-next'; }
    },
  }).then((ctl) => { if (preview && preview.el === el) preview.ctl = ctl; else ctl.stop(); });
}
function stopPreview() {
  if (!preview) return;
  if (preview.ctl) preview.ctl.stop();
  preview.el.remove();
  preview = null;
}
ctx.actions['studio-preview-toggle'] = (b) => {
  if (!preview || !preview.ctl) return;
  if (preview.ctl.paused) { preview.ctl.resume(); b.innerHTML = `${icon(ICONS.pause, 20)}Pause`; } else { preview.ctl.pause(); b.innerHTML = `${icon(ICONS.play, 20)}Reprendre`; }
};
ctx.actions['studio-preview-close'] = () => stopPreview();
ctx.actions['studio-preview-next'] = () => { stopPreview(); ctx.actions['studio-next'](); };

// ---------- Tutoriel pour le conteur ----------

function tutoSteps() {
  const child = esc(ctx.s.child.name || 'l’enfant');
  return [
    { e: '🛋️', t: 'Installez-vous', d: 'Un coin calme, le téléphone à une main de votre bouche. Avec des écouteurs, c’est encore mieux : vous entendez la musique de l’histoire sans qu’elle s’enregistre.' },
    { e: '🔴', t: 'Appuyez sur le rond rouge', d: 'Après 3, 2, 1, la musique de l’histoire démarre : lisez la page à voix haute, doucement, comme au bord du lit. Appuyez de nouveau pour arrêter. Besoin de souffler ? Le bouton pause arrête aussi la musique.' },
    { e: '🦉', t: 'Faites partir les bruitages', d: `Sur certaines pages, un gros bouton apparaît au-dessus du rond rouge (🐋, 🦉…). Touchez-le en lisant le mot indiqué : le bruitage part, et ${child} l’entendra exactement à ce moment-là. Pas touché ? Lunoo le place au mieux tout seul.` },
    { e: '🎧', t: 'Écoutez, puis envoyez', d: `Votre voix est nettoyée toute seule. Écoutez la page avec la musique et les bruitages, recommencez si vous voulez, puis page suivante. À la fin, tout part en un appui chez ${child}.` },
  ];
}
function openTuto(onDone) {
  const steps = tutoSteps();
  let k = 0;
  const el = document.createElement('div');
  el.className = 'studio-tuto';
  const draw = () => {
    const s = steps[k];
    el.innerHTML = `<div class="st-card">
      <div class="st-emoji">${s.e}</div>
      <h2>${s.t}</h2>
      <p>${s.d}</p>
      <div class="st-dots">${steps.map((_, j) => `<span class="${j === k ? 'on' : ''}"></span>`).join('')}</div>
      <button type="button" class="btn primary xl" data-tuto="next">${k < steps.length - 1 ? 'Suivant' : 'C’est parti !'}</button>
      ${k < steps.length - 1 ? '<button type="button" class="link-btn small light" data-tuto="skip">Passer</button>' : ''}
    </div>`;
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tuto]'); if (!b) return;
    if (b.dataset.tuto === 'next' && k < steps.length - 1) { k += 1; draw(); return; }
    el.remove(); setTutoSeen(); if (onDone) onDone();
  });
  draw();
  document.body.appendChild(el);
}
ctx.actions['studio-tuto'] = () => { if (st && !st.recording) openTuto(null); };

// ---------- Navigation, voix, fin ----------

ctx.actions['studio-page'] = (b) => { if (!st || st.recording || st.counting || st.busy) return; stopPreview(); st.page = Number(b.dataset.v); st.elapsed = 0; redraw(); };
ctx.actions['studio-next'] = () => { if (!st || st.recording || st.counting || st.busy) return; stopPreview(); st.page = Math.min(st.story.pages.length - 1, st.page + 1); st.elapsed = 0; redraw(); };
ctx.actions['studio-voice'] = async () => {
  if (!st) return;
  const v = await ask('Qui raconte cette histoire ?', st.voice || '', 'Mamie, Papa, Tonton…');
  if (v && st) { st.voice = v; redraw(); }
};
ctx.actions['studio-save'] = async () => {
  if (!st || st.recording || st.busy) return;
  stopPreview();
  if (ctx.remote) {
    const story = st.story, takes = st.takes.slice(), marks = marksObj();
    ctx.remote.voice = st.voice || ctx.remote.voice;
    stopStudio();
    remoteStudioDone(story, takes, marks);
    return;
  }
  const id = st.story.id, voice = st.voice || 'Famille';
  // Une même histoire peut avoir plusieurs voix ; la même personne remplace son enregistrement précédent.
  const old = sameVoice(ctx.s, id, voice);
  if (old && !(await confirmBox(`${voice} a déjà enregistré cette histoire. Remplacer l’ancien enregistrement ?`, 'Remplacer'))) return;
  const v = newVersion(ctx.s, id, { voice, pages: st.story.pages.length, from: 'tablette', marks: marksObj() });
  for (let k = 0; k < st.takes.length; k++) if (st.takes[k]) await audio.set(recKey(id, k, v.id), st.takes[k]);
  if (old) await removeVersion(ctx.s, id, old.id);
  await save();
  toast(`C’est enregistré : l’histoire est racontée par ${voice} !`);
  closeStudio();
};
function stopStudio() {
  stopPreview();
  if (st) { clearTimeout(st.countTimer); cancelAnimationFrame(st.raf); }
  if (st && st.stream) st.stream.getTracks().forEach((t) => t.stop());
  stopBed(0.5); duckBed(false);
  st = null;
}
function closeStudio() {
  stopStudio();
  go(ctx.remote ? 'rv-pick' : 'p-stories');
}
ctx.actions['studio-close'] = async () => {
  if (!st) return closeStudio();
  if (st.recording) { st.rec.onstop = null; try { st.rec.stop(); } catch (e) { /* rien */ } st.recording = false; }
  if (st.takes.some(Boolean) && !(await confirmBox('Quitter le studio ? Les pages enregistrées seront perdues.', 'Quitter'))) return;
  closeStudio();
};
