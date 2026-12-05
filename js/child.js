// Écrans de l'enfant : accueil, choix des histoires, lecture, moments, nuit, réveil.
import { ctx, esc, go, render, save, startRitual, nextStep, momentInfo, nightPhase, endNight, enterNight, toMin, keepAwake, freeDone } from './ctx.js';
import { ANIMALS, PALETTES, ICONS, MOMENTS, SOUNDS, momentAnimal, sleepAnimal, storyLength, DONE_SAY, momentTalk, WORLDS, WORLD_ORDER } from './data.js';
import { animalSVG, icon, moonSVG, sceneFor } from './animal.js';
import { parentCorner } from './ui.js';
import { playable, findItem, playStory, randomItems } from './narrator.js';
import { renderCard } from './cards.js';
import { ludoReady, rescueVideos } from './ludo.js';
import { stopAmbience, startAmbience, startBed, stopBed, bedPlaying, setBedMuted, chime, preloadSounds, storySoundNames, unlockAudio, setStoryVolume } from './sound.js';
import { currentSlot, setOverride } from './clock.js';
import { canDo, canNext, nextLabel, buttonLabel, doneToday, dayKey, speak } from './rewards.js';

const pal = () => PALETTES[ctx.s.child.color] || PALETTES.corail;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

// ---------- Accueil ----------
// Animal du moment + son décor animé (bulles au bain, gouttes sous la douche…).
export { hhmm };
export function sceneBlock(kind, asleep, size, animal = null) {
  // Tout ce qui dort (dodo, nuit, bientôt le matin) prend l'animal de la nuit choisi par la famille.
  const a = animal || (['dodo', 'nuit', 'soon'].indexOf(kind) >= 0 ? sleepAnimal(ctx.s) : momentAnimal(kind));
  const sc = sceneFor(kind, { asleep });
  return `${animalSVG(a, { size, cls: sc.cls || (asleep ? '' : 'bob'), asleep, label: ANIMALS[a].label })}${sc.html}`;
}
function activityBadge(info, size = 120) {
  return `<span class="act-badge pulse" style="width:${size}px;height:${size}px;background:${info.dark ? '#2E3270' : '#fff'};color:${info.dark ? '#F5C451' : '#1F2250'}">${icon(ICONS[info.icon] || ICONS.clock, Math.round(size * 0.52))}</span>`;
}

// Horloge à aiguilles : la part colorée montre le temps qui reste avant le prochain moment,
// et l'icône du prochain moment est posée sur le cadran, à son heure.
const pt = (cx, r, deg) => [cx + r * Math.sin(deg * Math.PI / 180), cx - r * Math.cos(deg * Math.PI / 180)];
export function clockFace(next, size = 150, dark = false) {
  const d = new Date(), h = d.getHours() % 12, m = d.getMinutes();
  const aH = (h + m / 60) * 30, aM = m * 6;
  const cx = 60, R = 50;
  let wedge = '', marker = '';
  if (next) {
    const nowT = d.getHours() * 60 + m;
    const diff = (next.min - nowT + 1440) % 1440;
    if (diff > 0 && diff < 720) {
      const aN = aH + diff / 2; // 0,5° par minute pour la petite aiguille
      const [x1, y1] = pt(cx, R - 4, aH), [x2, y2] = pt(cx, R - 4, aN);
      wedge = `<path class="cf-wedge" d="M${cx} ${cx} L${x1.toFixed(1)} ${y1.toFixed(1)} A${R - 4} ${R - 4} 0 ${diff > 360 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${next.info.bg === '#FFFFFF' ? '#F5C451' : next.info.bg}"/>`;
      const [mx, my] = pt(cx, R + 1, aN);
      marker = `<g transform="translate(${(mx - 9).toFixed(1)} ${(my - 9).toFixed(1)})"><circle cx="9" cy="9" r="11" fill="#fff" stroke="#1F2250" stroke-width="2"/><svg x="2" y="2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F2250" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[next.info.icon] || ICONS.clock}"/></svg></g>`;
    }
  }
  const ticks = Array.from({ length: 12 }, (_, i) => { const [a, b] = pt(cx, R - 2, i * 30), [c2, d2] = pt(cx, R - (i % 3 ? 7 : 11), i * 30); return `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c2.toFixed(1)}" y2="${d2.toFixed(1)}"/>`; }).join('');
  return `<svg class="clockface ${dark ? 'dark' : ''}" viewBox="-6 -6 132 132" width="${size}" height="${size}" role="img" aria-label="Il est ${d.getHours()} heures ${m}">
    <circle cx="${cx}" cy="${cx}" r="${R}" class="cf-bg"/>${wedge}<g class="cf-ticks">${ticks}</g>
    <line class="cf-h" id="cf-h" x1="60" y1="60" x2="60" y2="30" transform="rotate(${aH.toFixed(1)} 60 60)"/>
    <line class="cf-m" id="cf-m" x1="60" y1="60" x2="60" y2="18" transform="rotate(${aM} 60 60)"/>
    <circle cx="60" cy="60" r="5" class="cf-dot"/>${marker}</svg>`;
}


const doneTodayFor = (sl) => { const r = ctx.s.rewards; return !!(r && r.done[dayKey()] && r.done[dayKey()][sl.id]); };
// À l'heure du dodo (ou de la sieste) : un bouton à maintenir lance la nuit. Rien n'est automatique.
function holdBtn(type, label, ico) {
  return `<button type="button" class="night-hold" data-nighthold="${type}" aria-label="Gardez le doigt appuyé : ${label}">
    <i class="nh-bar"></i>${icon(ico, 30)}<span><strong>${label}</strong><small>Pour les grands : gardez le doigt appuyé</small></span></button>`;
}
function nightHoldBtn(cur) {
  const type = cur.type === 'sieste' ? 'sieste' : 'soir';
  return holdBtn(type, type === 'sieste' ? 'Lancer la sieste' : 'Lancer la nuit', ICONS.nuit);
}
// Pendant le moment « Histoire » de la journée : les histoires seules, sans lancer la nuit.
const storiesHoldBtn = () => holdBtn('free', 'Lancer les histoires', ICONS.histoire);
// Pendant le moment « Apprendre » : seulement les histoires pour apprendre.
const learnHoldBtn = () => holdBtn('learn', 'Lancer « Apprendre »', ICONS.star);
// Pendant le moment « Vidéos » (Ludothèque activée et pas vide) : les grands lancent les vidéos.
const videoHoldBtn = () => (ludoReady() ? holdBtn('video', 'Lancer les vidéos', ICONS.tv) : '');
let nhT = null, nhB = null;
function nhStop() { clearTimeout(nhT); nhT = null; if (nhB) nhB.classList.remove('holding'); nhB = null; }
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest && e.target.closest('[data-nighthold]');
  if (!b) return;
  e.preventDefault(); nhStop(); nhB = b;
  try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
  const sec = ctx.s.access.hold || 3;
  b.style.setProperty('--hold', sec + 's');
  b.classList.add('holding');
  nhT = setTimeout(() => { const t = b.dataset.nighthold; nhStop(); if (navigator.vibrate) navigator.vibrate(30); ctx.actions['ask-launch']({ dataset: { v: t } }); }, sec * 1000);
});
document.addEventListener('pointerup', () => { if (nhB) nhStop(); }, true);
document.addEventListener('pointercancel', () => { if (nhB) nhStop(); }, true);
document.addEventListener('pointerleave', (e) => { if (nhB && e.target === nhB) nhStop(); }, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-nighthold]')) e.preventDefault(); });

function rewardBtn(cur) {
  if (!ctx.s.rewards || !ctx.s.rewards.on || !canDo(cur)) return '';
  if (doneToday(cur.id)) return `<div class="done-chip">★ C'est fait, bravo !</div>`;
  return `<button type="button" class="done-btn" data-act="child-done" data-type="${cur.type}" data-slot="${esc(cur.id)}" data-animal="${esc(cur.info.animal)}">${icon(ICONS.check, 34)}${esc(cur.type === 'perso' || cur.say ? "C'est fait !" : buttonLabel(cur.type))}</button>`;
}

// Bouton « Étape suivante » (réglé pour chaque moment dans l'espace parent).
function nextBtn(cur, next) {
  // Étape obligatoire sans bouton « C'est fait ! » : il faut bien un bouton pour la valider.
  const mustValidate = cur.must && !(ctx.s.rewards && ctx.s.rewards.on && canDo(cur));
  if ((!canNext(cur) && !mustValidate) || !next || cur.info.asleep) return '';
  return `<button type="button" class="next-btn" data-act="child-next" data-v="${esc(next.id)}">${icon(ICONS.next, 30)}${esc(nextLabel(cur.type))}</button>`;
}
ctx.actions['child-next'] = (b) => {
  setOverride(ctx.s, b.dataset.v);
  try { chime(); } catch (e) { /* pas de son */ }
  save();
  render();
};

const hhmm = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
let handTimer = null;
function clockHome() {
  const s = ctx.s, c = s.child;
  const { cur, next, today, progress } = currentSlot(s);
  // Moment déjà fait : on ne répète pas « c'est l'heure de la douche », on attend le suivant en temps libre.
  const waiting = s.rewards && s.rewards.on && canDo(cur) && doneToday(cur.id);
  const info = waiting ? { ...cur.info, bg: pal().bg, say: DONE_SAY[cur.type] || 'C’est fait !', icon: 'check', asleep: false, dark: false } : cur.info;
  const kind = waiting ? 'libre' : cur.type;
  const dark = !!info.dark;
  const sc = s.schedule;
  const napTime = cur.type === 'sieste';
  const nowT = nowMin();
  return `<div class="screen child home clockhome ${dark ? 'dark' : ''}" style="background:${info.bg}">
    ${parentCorner(info.bg, dark ? '#F5C451' : '#E2B24C')}
    <div class="ch-top"><h1 class="hello">Coucou ${esc(c.name)} !</h1></div>
    <div class="ch-main">
      <div class="ch-animal" data-act="say" data-wait="${waiting ? 1 : ''}" role="button" aria-label="Écouter : ${esc(info.say)}">
        ${sceneBlock(kind, !!info.asleep, 320, waiting ? null : info.animal)}
        ${activityBadge(info)}
      </div>
      <div class="ch-side">
        <div class="ch-sayrow"><div class="ch-clock"><span class="ch-digital" id="ch-digital">${hhmm()}</span></div><span class="ch-say">${esc(info.say)}${waiting ? '<small>En attendant : temps libre</small>' : ''}</span></div>
        ${waiting ? '' : rewardBtn(cur)}
        ${waiting ? '' : nextBtn(cur, next)}
        ${!waiting && info.asleep ? nightHoldBtn(cur) : ''}
        ${!waiting && cur.type === 'histoire' ? storiesHoldBtn() : ''}
        ${!waiting && cur.type === 'apprendre' ? learnHoldBtn() : ''}
        ${!waiting && cur.type === 'video' ? videoHoldBtn() : ''}
      </div>
    </div>
    <ol class="day-strip" aria-label="Ma journée">
      ${today.map((sl) => {
        const early = nowT < today[0].min;
        // « Passé » seulement avant le moment affiché (une étape obligatoire en cours retient les suivantes).
        const st = (sl === cur || (early && sl.type === 'dodo')) ? 'now' : (!early && today.indexOf(sl) < today.indexOf(cur) ? 'past' : '');
        const star = doneTodayFor(sl) ? '<span class="ds-star" aria-label="fait">★</span>' : '';
        const jump = sl.type !== 'reveil' && st !== 'now' ? `data-jump="${esc(sl.id)}"` : '';
        return `<li class="ds ${st} ${star ? 'done' : ''}" ${jump} style="background:${sl.info.bg};${sl.info.dark ? 'color:#FBF6EE' : ''}">${star}${icon(ICONS[sl.info.icon] || ICONS.clock, 28)}<span class="sr-only">${esc(sl.info.label)} ${sl.time}</span></li>`;
      }).join('')}
    </ol>
  </div>`;
}

// Grandes animations sur tout l'écran, toutes les 15 secondes, selon le moment (bain : des bulles partout…).
// Légères pour une vieille tablette : une vingtaine d'éléments animés en CSS, retirés après chaque vague.
const BURSTS = {
  bain: { kind: 'up', n: 26, items: ['bulle'] },
  douche: { kind: 'down', n: 30, items: ['goutte'] },
  manger: { kind: 'down', n: 20, items: ['🥕', '🥦', '🍅', '🌽', '🥒', '🥔', '🥬', '🍆', '🥕', '🍎'] },
  dents: { kind: 'twinkle', n: 18, items: ['✨', '⭐', '✦'] },
  habiller: { kind: 'down', n: 14, items: ['👕', '👖', '🧦', '🧢', '👟'] },
  reveil: { kind: 'twinkle', n: 16, items: ['☀️', '✨', '🌼'] },
  jeu: { kind: 'up', n: 16, items: ['🎈', '⭐', '🎈', '⚽'] },
  sortie: { kind: 'down', n: 16, items: ['🍃', '🌼', '🍂', '🍃'] },
  calme: { kind: 'twinkle', n: 12, items: ['✦', '⭐'] },
  apprendre: { kind: 'twinkle', n: 16, items: ['🔤', '🔢', '⭐', '🎨', '🍎', '✨'] },
};
let burstTimer = null, burstFirst = null;
function burst(screen, type) {
  const b = BURSTS[type];
  if (!b || !screen.isConnected || document.visibilityState !== 'visible') return;
  const wrap = document.createElement('div');
  wrap.className = `burst burst-${b.kind}`;
  wrap.setAttribute('aria-hidden', 'true');
  let html = '';
  for (let i = 0; i < b.n; i++) {
    const it = b.items[i % b.items.length], x = Math.round(Math.random() * 94), y = Math.round(10 + Math.random() * 75);
    const dur = (3.2 + Math.random() * 2.2).toFixed(2), delay = (Math.random() * 1.6).toFixed(2), size = Math.round((it === 'bulle' ? 30 : 26) + Math.random() * (it === 'bulle' ? 50 : 34));
    const pos = b.kind === 'twinkle' ? `left:${x}%;top:${y}%` : `left:${x}%`;
    const style = `${pos};font-size:${size}px;width:${size}px;height:${size}px;-webkit-animation-duration:${dur}s;animation-duration:${dur}s;-webkit-animation-delay:${delay}s;animation-delay:${delay}s`;
    html += it === 'bulle' ? `<i class="b-bulle" style="${style}"></i>` : it === 'goutte' ? `<i class="b-goutte" style="${style}"></i>` : `<i style="${style}">${it}</i>`;
  }
  wrap.innerHTML = html;
  screen.appendChild(wrap);
  const animal = screen.querySelector('.ch-animal .animal');
  if (animal) { animal.classList.remove('squash'); void animal.getBoundingClientRect(); animal.classList.add('squash'); setTimeout(() => animal.classList.remove('squash'), 900); }
  setTimeout(() => wrap.remove(), 7200);
}
function startBursts(el) {
  clearInterval(burstTimer); clearTimeout(burstFirst);
  const screen = el.querySelector('.screen.home'); if (!screen) return;
  const type = () => { const cs = ctx.s.clock && ctx.s.clock.on ? currentSlot(ctx.s) : null; return cs && !cs.cur.info.asleep ? cs.cur.type : null; };
  if (!BURSTS[type()]) return;
  burstFirst = setTimeout(() => burst(screen, type()), 2500);
  burstTimer = setInterval(() => burst(screen, type()), 15000);
}

ctx.screens.home = {
  mount(el) {
    startBursts(el);
    clearInterval(handTimer);
    handTimer = setInterval(() => {
      const d = new Date(), hEl = el.querySelector('#cf-h'), mEl = el.querySelector('#cf-m');
      if (hEl) {
        hEl.setAttribute('transform', `rotate(${((d.getHours() % 12) + d.getMinutes() / 60) * 30} 60 60)`);
        mEl.setAttribute('transform', `rotate(${d.getMinutes() * 6} 60 60)`);
      }
      const dg = el.querySelector('#ch-digital'); if (dg) dg.textContent = hhmm();
    }, 20000);
  },
  unmount() { clearInterval(handTimer); clearInterval(burstTimer); clearTimeout(burstFirst); },
  render() {
    if (ctx.s.clock && ctx.s.clock.on) return clockHome();
    const c = ctx.s.child, p = pal();
    const sc = ctx.s.schedule;
    return `<div class="screen child home" style="background:${p.bg}">
      ${parentCorner(p.bg)}
      <h1 class="hello">Coucou ${esc(c.name)} !</h1>
      <div class="home-main">
        <div class="home-animal">${animalSVG(sleepAnimal(ctx.s), { size: 340, cls: 'bob', label: ANIMALS[sleepAnimal(ctx.s)].label })}</div>
      </div>
    </div>`;
  },
};
ctx.actions.say = (b) => { const { cur, next } = currentSlot(ctx.s); speak(momentTalk(cur, ctx.s.child.name, next, !!b.dataset.wait)); };
ctx.actions['free-stories'] = () => ctx.actions['open-launch']({ dataset: { v: 'free' } });

// ---------- Choix des histoires ----------
// La longueur se lit sans savoir lire : 1, 2 ou 3 petites lunes.
const lenLevel = (m) => ({ courte: 1, moyenne: 2, longue: 3 })[storyLength(m).id];
const moons = (n) => `<span class="moons" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
let pickState = { sel: [], tab: 'toutes' };
ctx.screens.pick = {
  render(p) {
    const max = p.max || 0; // 0 = sans limite
    // Une carte par voix : la même histoire racontée par Mamie et par Papa apparaît deux fois.
    const learn = p.pool === 'learn';
    const stories = playable(ctx.s, p.pool || 'sleep');
    const voices = Array.from(new Set(stories.map((x) => x.voice)));
    const tab = pickState.tab;
    let items = stories;
    if (['courte', 'moyenne', 'longue'].includes(tab)) items = stories.filter((x) => x.minutes && storyLength(x.minutes).id === tab);
    else if (tab.indexOf('v:') === 0) items = stories.filter((x) => x.voice === tab.slice(2));
    else if (tab.indexOf('w:') === 0) items = stories.filter((x) => x.world === tab.slice(2));
    else if (tab.indexOf('l:') === 0) items = stories.filter((x) => x.level === tab.slice(2));
    const worlds = WORLD_ORDER.filter((w) => stories.some((x) => x.world === w));
    const sel = pickState.sel;
    const count = sel.length;
    const full = max && count >= max;
    const tabs = [['toutes', 'Toutes']]
      .concat(voices.length > 1 ? voices.map((v) => ['v:' + v, `${icon(ICONS.coeur, 16)} ${esc(v)}`]) : [])
      .concat(worlds.length > 1 ? worlds.map((w) => ['w:' + w, `<span class="tab-ico">${animalSVG(WORLDS[w].animal, { size: 30 })}</span>${WORLDS[w].short}`]) : [])
      .concat(learn ? [['l:petits', '★ Petits'], ['l:grands', '★★ Grands']] : [['courte', moons(1) + ' Petites'], ['moyenne', moons(2) + ' Moyennes'], ['longue', moons(3) + ' Longues']]);
    return `<div class="screen child pick" style="background:${pal().bg}">
      ${parentCorner(pal().bg)}
      <div class="pick-head">
        <button type="button" class="round-btn" data-act="pick-back" aria-label="Retour">${icon(ICONS.back, 34)}</button>
        <h1>${learn ? 'Qu’est-ce qu’on apprend ?' : `Quelle histoire ${ctx.ritual ? 'ce soir' : ''} ?`}</h1>
        ${max ? `<div class="slots" aria-label="${count} sur ${max}">${Array.from({ length: max }, (_, i) => `<span class="${i < count ? 'on' : ''}" style="${i < count ? `background:${pal().body}` : ''}"></span>`).join('')}<strong>${count} sur ${max}</strong></div>`
          : `<div class="slots" aria-label="${count} choisies"><strong>${count ? `${count} choisie${count > 1 ? 's' : ''}` : 'Autant que tu veux'}</strong></div>`}
      </div>
      ${stories.length ? `<div class="tabs">
        ${tabs.map(([id, l]) => `<button type="button" class="tab ${tab === id ? 'sel' : ''}" aria-pressed="${tab === id}" data-act="pick-tab" data-v="${esc(id)}">${l}</button>`).join('')}
      </div>` : ''}
      <div class="story-grid">
        ${items.length ? items.map((s) => {
          const idx = sel.indexOf(s.key);
          return `<button type="button" class="story-card fam ${idx >= 0 ? 'sel' : ''} ${full && idx < 0 ? 'dim' : ''}" style="${idx >= 0 ? `border-color:${pal().body}` : ''}" aria-pressed="${idx >= 0}" data-act="pick-story" data-v="${esc(s.key)}" data-max="${max}">
            <span class="thumb" style="background:${s.bg}">${animalSVG(s.animal || 'hibou', { size: 116 })}
              ${idx >= 0 ? `<span class="order" style="background:${pal().body}">${idx + 1}</span>` : ''}
              <span class="voice-tag fam">${icon(ICONS.coeur, 16)}${esc(s.voice)}</span>
              ${s.minutes ? `<span class="len-tag len-${storyLength(s.minutes).id}" aria-label="Environ ${s.minutes} minutes">${moons(lenLevel(s.minutes))}<b>${s.minutes} min</b></span>` : ''}</span>
            <span class="story-title">${esc(s.title)}</span>
          </button>`;
        }).join('') : `<div class="empty pick-empty">${animalSVG(sleepAnimal(ctx.s), { size: 120, asleep: true })}<p>Pas encore d’histoire ici.<br>Demande à un grand !</p></div>`}
      </div>
      <div class="pick-foot"><button type="button" class="btn primary xl go-btn" data-act="pick-go" ${sel.length ? '' : 'disabled'}>C'est parti ! ${icon(ICONS.play, 26, 'fill="#F5C451" stroke="none"')}</button></div>
    </div>`;
  },
  unmount() {},
};
ctx.actions['pick-tab'] = (b) => { pickState.tab = b.dataset.v; render(); };
ctx.actions['pick-story'] = (b) => {
  const id = b.dataset.v, max = Number(b.dataset.max);
  const sel = pickState.sel;
  const i = sel.indexOf(id);
  if (i >= 0) sel.splice(i, 1); else if (!max || sel.length < max) sel.push(id);
  render();
};
ctx.actions['pick-back'] = () => {
  pickState = { sel: [], tab: 'toutes' };
  if (ctx.ritual) { ctx.ritual = null; stopAmbience(); go('home'); return; }
  freeDone();
};
ctx.actions['pick-go'] = () => {
  const ids = pickState.sel.slice();
  pickState = { sel: [], tab: 'toutes' };
  if (ctx.ritual) ctx.ritual.chosen = ids; else ctx.free = { chosen: ids, rescue: !!(ctx.free && ctx.free.rescue) };
  go('player', { i: 0 });
};


const hhmmNow = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

// ---------- Lecture ----------
let player = null;
ctx.screens.player = {
  render(p) {
    const chosen = (ctx.ritual ? ctx.ritual.chosen : (ctx.free && ctx.free.chosen)) || [];
    const story = findItem(ctx.s, chosen[p.i]);
    if (!story) return '<div class="screen night-black"></div>';
    const next = findItem(ctx.s, chosen[p.i + 1]);
    const c = ctx.s.child;
    return `<div class="screen child player ${story.learn && !ctx.ritual ? 'day' : ''}">
      ${parentCorner('#221A30', '#D9A93F', 0.35)}
      <div class="player-art ${story.cards ? 'learn' : ''}" id="learn-stage">${story.cards ? `<div class="learn-wait">${animalSVG(story.animal || 'singe', { size: 200, cls: 'hop' })}</div>` : animalSVG(story.animal || 'hibou', { size: 300, cls: 'breathe' })}</div>
      <div class="player-info">
        <span class="muted-warm">${ctx.free && ctx.free.endless ? `Histoire ${p.i + 1} · sans limite` : `Histoire ${p.i + 1} sur ${chosen.length}`}</span>
        <h1>${esc(story.title)}</h1>
        <span class="voice-line fam">${icon(ICONS.coeur, 24)}Racontée par <strong>${esc(story.voice)}</strong>${story.minutes ? ` · environ ${story.minutes} min` : ''}</span>
        <div class="bar"><div class="bar-fill" id="prog"></div></div>
        <div class="player-ctl">
          <button type="button" class="play-btn" data-act="player-toggle" aria-label="Pause" id="play-btn">${icon(ICONS.pause, 46, 'fill="#221A30" stroke="none"')}</button>
          ${next ? `<div class="next-up"><span class="muted-warm">Ensuite</span><strong>${esc(next.title)}</strong><span class="muted-warm small">par ${esc(next.voice)}</span></div>` : ''}
        </div>
        ${volCtl()}
        <div class="player-skip">
          <button type="button" class="hold-btn" data-holdact="skip">${icon(ICONS.next, 24)}<span>${next ? 'Histoire suivante' : 'Finir l’histoire'}</span><i class="hold-bar"></i></button>
          ${story.learn && !ctx.ritual ? '' : `<button type="button" class="hold-btn" data-holdact="sleep">${icon(ICONS.nuit, 24)}<span>Dormir maintenant</span><i class="hold-bar"></i></button>`}
        </div>
        <span class="muted-warm small">Pour les grands : gardez le doigt appuyé sur un bouton. ${ctx.ritual ? 'Après la dernière histoire, la nuit et son doux bruit commencent tout seuls.' : ''}</span>
      </div>
    </div>`;
  },
  mount(el, p) {
    const chosen = (ctx.ritual ? ctx.ritual.chosen : (ctx.free && ctx.free.chosen)) || [];
    const story = findItem(ctx.s, chosen[p.i]);
    curPlay = { story, i: p.i, chosen };
    if (!story) { if (ctx.ritual) nextStep(); else go('home'); return; }
    // Avant la première histoire du coucher : un compte à rebours, le temps de s'allonger dans le lit.
    const cd = Number(ctx.s.countdown) || 0;
    if (p.i === 0 && !p.counted && cd > 0 && (ctx.ritual || (ctx.free && ctx.free.rescue)) && !story.learn) {
      try { unlockAudio(); } catch (e) { /* rien */ }
      return countdown(el, cd, () => { if (curPlay && curPlay.story === story) startPlayer(el, p, story, chosen); });
    }
    startPlayer(el, p, story, chosen);
  },
  unmount() { stopCountdown(); if (player) player.stop(); player = null; curPlay = null; },
};
// Volume des histoires : − et +, dix crans (de 10 à 100 %), gardé pour les prochaines fois.
const volLevel = () => Math.round((ctx.s.storyVol == null ? 1 : ctx.s.storyVol) * 10);
const volBars = (n) => Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}" style="height:${8 + i * 2.4}px"></i>`).join('');
function volCtl() {
  const n = volLevel();
  return `<div class="vol-ctl" role="group" aria-label="Volume de l’histoire">
    <button type="button" class="vol-btn" data-act="vol-step" data-v="-1" aria-label="Moins fort">−</button>
    <span class="vol-mid">${icon(ICONS.sound, 22)}<span class="vol-bars" id="vol-bars" aria-live="polite" aria-label="Volume ${n * 10} %">${volBars(n)}</span></span>
    <button type="button" class="vol-btn" data-act="vol-step" data-v="1" aria-label="Plus fort">+</button>
  </div>`;
}
ctx.actions['vol-step'] = (b) => {
  const n = Math.max(1, Math.min(10, volLevel() + Number(b.dataset.v)));
  ctx.s.storyVol = n / 10; save();
  setStoryVolume(ctx.s.storyVol);
  const bars = document.getElementById('vol-bars');
  if (bars) { bars.innerHTML = volBars(n); bars.setAttribute('aria-label', `Volume ${n * 10} %`); }
};
let cdTimer = null;
function stopCountdown() { if (cdTimer) clearInterval(cdTimer); cdTimer = null; }
// Écran du compte à rebours : l'animal de la nuit, « Installe-toi bien dans ton lit », un grand chiffre qui descend.
function countdown(el, secs, done) {
  const box = document.createElement('div');
  box.className = 'cd-wrap';
  box.innerHTML = `<div class="cd-animal">${animalSVG(sleepAnimal(ctx.s), { size: 220, cls: 'breathe' })}</div>
    <p class="cd-say">Installe-toi bien dans ton lit, ${esc(ctx.s.child.name || '')}…<br>l’histoire arrive.</p>
    <div class="cd-num" id="cd-num">${secs}</div>
    <button type="button" class="hold-btn cd-skip" data-holdact="cd-now">${icon(ICONS.play, 22)}<span>Commencer maintenant</span><i class="hold-bar"></i></button>`;
  el.querySelector('.player').appendChild(box);
  speak(`Installe-toi bien dans ton lit. L’histoire arrive.`);
  let left = secs;
  const finish = () => { stopCountdown(); cdNow = null; box.classList.add('out'); setTimeout(() => box.remove(), 700); done(); };
  cdNow = finish;
  stopCountdown();
  cdTimer = setInterval(() => {
    left -= 1;
    const n = box.querySelector('#cd-num');
    if (n) { n.textContent = Math.max(0, left); n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
    if (left <= 0) finish();
  }, 1000);
}
let cdNow = null;
function startPlayer(el, p, story, chosen) {
    const prog = el.querySelector('#prog');
    let base = 0, span = 1;
    playStory(story, ctx.s, {
      onProgress: (f, page, total) => { base = f; span = total ? 1 / total : 0; prog.style.width = (f * 100) + '%'; },
      onTime: (t) => { prog.style.width = ((base + t * span) * 100) + '%'; },
      // Histoire « Apprendre » : l'image du moment, en grand.
      onCard: (page, k) => {
        const stage = el.querySelector('#learn-stage'), c = story.cards && story.cards[page] && story.cards[page][k];
        if (!stage || !c) return;
        stage.innerHTML = renderCard(c, 'big');
      },
      onEnd: () => afterStory(p.i, chosen),
    }).then((ctl) => { player = ctl; });
    // Les sons de l'histoire suivante (ambiance surtout) sont préparés pendant celle-ci : sur un vieil iPad,
    // les décoder prend plusieurs secondes, et l'histoire suivante démarrait sans son ambiance.
    const nx = findItem(ctx.s, chosen[p.i + 1]);
    if (nx) setTimeout(() => { if (curPlay && curPlay.story === story) preloadSounds(storySoundNames(nx), 60000); }, 12000);
    if (ctx.ritual) el.querySelector('.player').classList.add('fading');
}
// Après une histoire (finie ou passée) : la suivante, sinon la suite du rituel (la nuit), sinon l'accueil.
function afterStory(i, chosen) {
  // Sans limite (secours de la nuit) : on ajoute d'autres histoires au hasard, sans répéter la dernière.
  if (i + 1 >= chosen.length && !ctx.ritual && ctx.free && ctx.free.endless) {
    const more = randomItems(ctx.s, 3, ctx.free.pool || 'sleep');
    if (more.length > 1 && more[0] === chosen[chosen.length - 1]) more.push(more.shift());
    more.forEach((k) => chosen.push(k));
  }
  if (i + 1 < chosen.length) go('player', { i: i + 1 });
  else if (ctx.ritual) nextStep();
  else freeDone();
}
let curPlay = null;
/** Passer à l'histoire suivante (panneau « Pour les grands »). */
export function skipStory() {
  if (!curPlay) return;
  const { i, chosen } = curPlay;
  if (player) player.stop();
  player = null;
  afterStory(i, chosen);
}
/** Couper ou remettre l'ambiance de l'histoire en cours. Renvoie true si elle joue. */
export function toggleStoryAmbience() {
  if (bedPlaying()) { stopBed(1); setBedMuted(true); return false; }
  setBedMuted(false);
  if (curPlay && curPlay.story && curPlay.story.amb) { startBed(curPlay.story.amb, ctx.s.sound.cap); return true; }
  return false;
}
/** Arrêter les histoires et passer directement à la nuit (ou à la sieste). */
export function sleepNow() {
  if (player) player.stop();
  player = null;
  if (ctx.ritual) { ctx.ritual.idx = ctx.ritual.steps.length - 2; return nextStep(); }
  if (ctx.night) return freeDone(); // secours de la nuit : retour à la veilleuse
  const { cur } = currentSlot(ctx.s);
  enterNight(cur.type === 'sieste' && ctx.s.schedule.nap.on ? 'sieste' : 'soir');
}
// Boutons « à garder appuyé » (1,5 s) : visibles pour les parents, difficiles à déclencher par hasard.
let holdT = null, holdB = null;
function stopHold() { clearTimeout(holdT); holdT = null; if (holdB) holdB.classList.remove('holding'); holdB = null; }
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest && e.target.closest('[data-holdact]');
  if (!b) return;
  e.preventDefault();
  stopHold();
  holdB = b;
  try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
  b.classList.add('holding');
  holdT = setTimeout(() => { const act = b.dataset.holdact; stopHold(); if (act === 'cd-now') { if (cdNow) cdNow(); } else if (act === 'skip') skipStory(); else sleepNow(); }, 1500);
});
// On n'annule que si le doigt se lève ou quitte vraiment le bouton (pas en passant sur l'icône ou le texte à l'intérieur).
document.addEventListener('pointerup', () => { if (holdB) stopHold(); }, true);
document.addEventListener('pointercancel', () => { if (holdB) stopHold(); }, true);
document.addEventListener('pointerleave', (e) => { if (holdB && e.target === holdB) stopHold(); }, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-holdact]')) e.preventDefault(); });
ctx.actions['player-amb'] = (b) => { const on = toggleStoryAmbience(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
ctx.actions['player-toggle'] = (b) => {
  if (!player) return;
  if (player.paused) { player.resume(); b.innerHTML = icon(ICONS.pause, 46, 'fill="#221A30" stroke="none"'); b.setAttribute('aria-label', 'Pause'); }
  else { player.pause(); b.innerHTML = icon(ICONS.play, 46, 'fill="#221A30" stroke="none"'); b.setAttribute('aria-label', 'Lecture'); }
};

// ---------- Moment du rituel (jeu, bain, temps calme) ----------
let momentTimer = null;
ctx.screens.moment = {
  render(p) {
    const m = momentInfo(p.id), c = ctx.s.child;
    const r = ctx.ritual;
    return `<div class="screen child moment ${m.dark ? 'dark' : ''}" style="background:${m.bg}">
      ${parentCorner(m.bg)}
      <span class="moment-step">${r ? `Étape ${r.idx + 1} sur ${r.steps.length}` : ''}</span>
      <div class="moment-animal">${sceneBlock(p.id, false, 320)}</div>
      <h1>${m.text}</h1>
      <div class="moment-bar" aria-hidden="true"><span id="mbar"></span></div>
      <div class="moment-time" id="mtime">${p.dur} min</div>
    </div>`;
  },
  mount(el, p) {
    const end = Date.now() + p.dur * 60000;
    const t = el.querySelector('#mtime');
    clearInterval(momentTimer);
    momentTimer = setInterval(() => {
      const left = Math.max(0, end - Date.now());
      const min = Math.ceil(left / 60000);
      t.textContent = left > 60000 ? `${min} min` : 'Presque fini…';
      const mb = el.querySelector('#mbar'); if (mb) mb.style.width = (100 * left / (p.dur * 60000)) + '%';
      if (left <= 0) { clearInterval(momentTimer); nextStep(); }
    }, 1000);
  },
  unmount() { clearInterval(momentTimer); },
};
ctx.actions['moment-next'] = () => { clearInterval(momentTimer); nextStep(); };

// ---------- Nuit ----------
let nightTimer = null, touchTimer = null;
function nightProgress() {
  const n = ctx.night; if (!n) return 0;
  return Math.max(0, Math.min(1, (Date.now() - n.startedAt) / Math.max(1, n.wakeAt - n.startedAt)));
}
ctx.screens.night = {
  render(p = {}) {
    const phase = p.phase || nightPhase();
    const c = ctx.s.child, n = ctx.s.night;
    if (phase === 'soon') {
      return `<div class="screen child soon" data-act="night-touch">
        ${parentCorner('#3B2F4F', '#C9834F', 0.3)}
        <div class="sun low" aria-hidden="true"></div>
        <div class="soon-inner">${animalSVG(sleepAnimal(ctx.s), { size: 300, asleep: true, label: ANIMALS[sleepAnimal(ctx.s)].label + ' endormi' })}</div>
      </div>`;
    }
    // Trois modes, et rien d'autre que l'animal endormi (pas de texte, pas de lueur colorée) :
    // off = tout noir (l'animal n'apparaît que si l'enfant touche l'écran) ; faible = à moitié ; on = tout allumé.
    const mode = n.mode === 'faible' || n.mode === 'on' ? n.mode : 'off';
    const op = mode === 'off' ? 0 : (mode === 'faible' ? 0.5 : 1);
    return `<div class="screen night mode-${mode}" data-act="night-touch" aria-label="Nuit">
      ${parentCorner('#000', '#333', 0.25)}
      ${ctx.s.sound.type && ctx.s.sound.type !== 'aucun' ? `<button type="button" class="night-sound" data-act="night-sound" aria-label="Relancer le son de la nuit">${icon(ICONS.music, 26)}</button>` : ''}
      ${!p.preview && rescueVideos() ? `<button type="button" class="night-video ${ctx.s.sound.type && ctx.s.sound.type !== 'aucun' ? '' : 'alone'}" data-nighthold="video-night" aria-label="Vidéos de secours : gardez le doigt appuyé"><svg class="hold-ring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/></svg>${icon(ICONS.tv, 26)}</button>` : ''}
      <div class="night-animal ${op ? 'visible' : ''} ${p.showTouch && !op ? 'touched' : ''}" id="night-animal" style="--lvl:${op}">
        ${animalSVG(sleepAnimal(ctx.s), { size: 300, asleep: true, cls: 'sleep-breath', label: ANIMALS[sleepAnimal(ctx.s)].label + ' endormi' })}
        ${n.showClock !== false ? `<div class="night-clock" id="night-clock">${hhmmNow()}</div>` : ''}
      </div>
    </div>`;
  },
  mount() {
    keepAwake();
    clearInterval(nightTimer);
    let last = nightPhase();
    nightTimer = setInterval(() => {
      const nc = document.getElementById('night-clock'); if (nc) nc.textContent = hhmmNow(); // l'heure discrète des parents
      const ph = nightPhase();
      if (ph === 'wake') { clearInterval(nightTimer); go('wake'); }
      else if (ph !== last) { last = ph; render(); }
    }, 15000);
  },
  unmount() { clearInterval(nightTimer); clearTimeout(touchTimer); },
};
// Petit bouton discret : relance le son choisi pour la nuit (même durée et même fondu), si l'enfant se réveille.
ctx.actions['night-sound'] = (b) => {
  startAmbience(ctx.s.sound);
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  setTimeout(() => b.classList.remove('on'), 2500);
};
ctx.actions['night-touch'] = () => {
  if (!ctx.s.night.touchShow || nightPhase() !== 'night') return;
  const a = document.getElementById('night-animal');
  if (!a) return;
  a.classList.add('touched');
  clearTimeout(touchTimer);
  touchTimer = setTimeout(() => a.classList.remove('touched'), 10000);
};

// ---------- Réveil ----------
let wakeTimer = null;
ctx.screens.wake = {
  render() {
    const c = ctx.s.child, anim = ctx.s.wake.anim;
    return `<div class="screen child wake anim-${anim}" style="background:${anim === 'coucou' ? pal().bg : '#FDE7B0'}">
      ${parentCorner('#FDE7B0')}
      ${anim !== 'coucou' ? '<div class="sun rise" aria-hidden="true"></div>' : ''}
      <div class="wake-inner">${animalSVG('coq', { size: 320, cls: anim === 'etire' ? 'stretch' : 'wiggle' })}
        <h1>Bonjour ${esc(c.name)} !</h1>
        <p>Cocorico ! Le coq est réveillé : tu peux te lever !</p>
        <button type="button" class="btn primary xl" data-act="wake-done">Bonne journée !</button>
      </div>
    </div>`;
  },
  mount() {
    stopAmbience(false, 4);
    clearTimeout(wakeTimer);
    const mins = ctx.s.wake.offAfter || 15;
    wakeTimer = setTimeout(() => endNight(true), mins * 60000);
  },
  unmount() { clearTimeout(wakeTimer); },
};
ctx.actions['wake-done'] = () => endNight(true);
