// Suivi du texte et placement automatique des bruitages, sans reconnaissance vocale (marche hors ligne, partout).
// Principe : on découpe la page en mots et en phrases, on estime les syllabes, puis
//  - pendant la lecture : le surlignage avance quand la voix parle, s'arrête quand elle se tait,
//    et se recale au début de la phrase suivante à chaque vraie pause ;
//  - après la prise : on repère les pauses de l'enregistrement et on les fait correspondre aux fins de phrase
//    (programmation dynamique), puis on place chaque mot dans sa phrase au prorata des syllabes et du temps parlé.
// Fichier sans dépendance (testable sous Node). Code lu par Safari 12 : pas de ?. ni ??.
import { fxMatch } from './studio-help.js';

const LETTERS = /[A-Za-zÀ-ÿ0-9]/;
const VOWELS = /[aeiouyàâäéèêëîïôöûùüœæ]+/gi;

/** Découpe une page : tokens (mots avec leur ponctuation collée) et phrases. */
export function tokenize(text) {
  const tokens = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(text))) {
    const t = m[0];
    const word = LETTERS.test(t);
    let syl = 0;
    if (word) {
      const v = t.replace(/[’']/g, ' ').match(VOWELS);
      syl = Math.max(1, v ? v.length : 1);
      // e muet final : « belle » se dit en deux syllabes à voix normale, pas trois
      if (syl > 1 && /[^aeiouyàâéèêëîïôûù]e[s]?[^A-Za-zÀ-ÿ]*$/i.test(t)) syl -= 1;
    }
    tokens.push({ t, at: m.index, end: m.index + t.length, word, syl, sentEnd: /[.!?…]+[»"”)]*$/.test(t) });
  }
  // Une phrase qui finit sur une ouverture de guillemet orpheline n'en est pas une.
  const sentences = [];
  let from = 0, syl = 0;
  tokens.forEach((tk, i) => {
    tk.syl0 = 0; tk.sent = sentences.length;
    syl += tk.syl;
    if (tk.sentEnd || i === tokens.length - 1) { sentences.push({ from, to: i + 1, syl: Math.max(1, syl) }); from = i + 1; syl = 0; }
  });
  // Position de départ de chaque mot en syllabes (dans la page et dans sa phrase).
  let acc = 0;
  sentences.forEach((s) => {
    s.syl0 = acc;
    let inS = 0;
    for (let i = s.from; i < s.to; i++) { tokens[i].syl0 = acc; tokens[i].sylIn = inS; acc += tokens[i].syl; inS += tokens[i].syl; }
  });
  return { tokens, sentences, total: Math.max(1, acc) };
}

/** Index du mot qui déclenche un bruitage (-1 si aucun mot ne correspond). */
export function fxWordIndex(tok, text, name) {
  const m = fxMatch(text, name);
  if (!m) return -1;
  for (let i = 0; i < tok.tokens.length; i++) if (tok.tokens[i].end > m.index) return i;
  return -1;
}

// ---------- Pendant la lecture ----------

/**
 * Suiveur en direct. step(dtSec, level) à chaque image ; renvoie la position (en syllabes).
 * level = niveau du micro (crête 0..1). Le seuil se règle sur le bruit mesuré pendant le compte à rebours.
 */
export function liveFollower(tok, baseline) {
  const thr = Math.max(0.035, (baseline || 0) * 2.2);
  const PAUSE = 0.32;        // silence qui compte comme une vraie pause
  let rate = 3.3;            // syllabes par seconde parlée ; s'ajuste au débit du lecteur à chaque phrase
  let pos = 0, sil = 0, smooth = 0, jumped = false, talk = 0, blocked = 0;
  const sentOf = (p) => { for (let k = 0; k < tok.sentences.length; k++) { const s = tok.sentences[k]; if (p < s.syl0 + s.syl) return k; } return tok.sentences.length - 1; };
  const next = (k) => {
    const s = tok.sentences[k];
    // Débit réel de cette phrase -> on se cale dessus pour la suivante.
    if (talk > 0.6) rate = Math.max(2.2, Math.min(6.5, rate * 0.5 + (s.syl / talk) * 0.5));
    pos = tok.sentences[k + 1].syl0; talk = 0; blocked = 0;
  };
  return {
    get pos() { return pos; },
    step(dt, level) {
      smooth = smooth * 0.7 + level * 0.3;
      const k = sentOf(pos), s = tok.sentences[k], cap = s.syl0 + s.syl - 0.3;
      if (smooth > thr) {
        sil = 0; jumped = false; talk += dt;
        // On ne dépasse pas la fin de la phrase tant que le lecteur n'a pas marqué la pause…
        if (pos >= cap) {
          blocked += dt;
          // …sauf s'il continue clairement à parler : il a enchaîné sans respirer.
          if (blocked > 0.7 && k < tok.sentences.length - 1) next(k);
        } else pos = Math.min(pos + dt * rate, cap);
      } else {
        sil += dt;
        // Vraie pause en fin de phrase (au moins 55 % lus) : on passe à la phrase suivante.
        const enough = pos > s.syl0 + s.syl * 0.55 || (sil > 0.42 && talk * 5 >= s.syl * 0.85); // lecteur rapide : il a eu le temps de finir
        if (sil > PAUSE && !jumped && enough && k < tok.sentences.length - 1) { next(k); jumped = true; }
      }
      return pos;
    },
  };
}

/** Le mot en cours pour une position (index du token). */
export function tokenAt(tok, pos) {
  let idx = 0;
  for (let i = 0; i < tok.tokens.length; i++) { if (tok.tokens[i].syl0 <= pos) idx = i; else break; }
  return idx;
}

// ---------- Après la prise ----------

/**
 * Temps (s, dans la prise brute) du début de chaque mot. fr = énergie par tranche de 20 ms,
 * a = { start, end, thr } (analyse de master.js). Renvoie null si la prise est inexploitable.
 */
export function alignTokens(tok, fr, a, frameSec = 0.02) {
  const n = fr.length;
  if (!n || !(a.end > a.start)) return null;
  // Seuil voix / silence entre le bruit de fond et le niveau typique de la voix.
  const voicedLv = fr.filter((v) => v > a.thr).sort((x, y) => x - y);
  const med = voicedLv.length ? voicedLv[Math.floor(voicedLv.length / 2)] : a.thr;
  const thr = Math.max(a.thr, a.thr + (med - a.thr) * 0.12);
  const f0 = Math.floor(a.start / frameSec), f1 = Math.min(n, Math.ceil(a.end / frameSec));
  const voiced = new Uint8Array(n);
  for (let i = f0; i < f1; i++) voiced[i] = fr[i] > thr ? 1 : 0;
  // Petits trous (< 80 ms) bouchés : ce sont des consonnes, pas des pauses.
  for (let i = f0; i < f1; i++) if (!voiced[i]) { let j = i; while (j < f1 && !voiced[j]) j++; if (j - i < 4 && i > f0 && j < f1) for (let k = i; k < j; k++) voiced[k] = 1; i = j; }
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + voiced[i];
  const vt = (fa, fb) => (pre[Math.max(fa, Math.min(n, fb))] - pre[fa]) * frameSec; // temps parlé entre deux tranches
  // Pauses candidates (≥ 200 ms).
  const pauses = [];
  for (let i = f0; i < f1; i++) if (!voiced[i]) { let j = i; while (j < f1 && !voiced[j]) j++; if ((j - i) * frameSec >= 0.2 && i > f0 && j < f1) pauses.push({ a: i, b: j, len: (j - i) * frameSec }); i = j; }
  const S = tok.sentences, N = S.length;
  const totalV = vt(f0, f1);
  if (totalV < 0.3) return null;
  const r = totalV / tok.total; // secondes parlées par syllabe pour cette prise
  const cost = (fa, fb, syl) => { const d = vt(fa, fb), e = syl * r; return (d - e) * (d - e) / (e + 0.4); };
  const BONUS = 1.6;
  let bounds = []; // pour chaque frontière entre phrases : { a, b } en tranches
  if (N > 1 && pauses.length >= N - 1) {
    const K = pauses.length, INF = 1e18;
    let prev = new Float64Array(K).fill(INF);
    const back = [];
    for (let k = 0; k < K; k++) prev[k] = cost(f0, pauses[k].a, S[0].syl) - BONUS * Math.min(pauses[k].len, 1.2);
    for (let i = 1; i < N - 1; i++) {
      const cur = new Float64Array(K).fill(INF), bk = new Int32Array(K).fill(-1);
      for (let k = i; k < K; k++) {
        for (let j = i - 1; j < k; j++) {
          if (prev[j] >= INF) continue;
          const c = prev[j] + cost(pauses[j].b, pauses[k].a, S[i].syl) - BONUS * Math.min(pauses[k].len, 1.2);
          if (c < cur[k]) { cur[k] = c; bk[k] = j; }
        }
      }
      back.push(bk); prev = cur;
    }
    let best = -1, bc = INF;
    for (let k = N - 2; k < K; k++) { if (prev[k] >= INF) continue; const c = prev[k] + cost(pauses[k].b, f1, S[N - 1].syl); if (c < bc) { bc = c; best = k; } }
    if (best < 0) return null;
    const idx = [best];
    for (let i = back.length - 1; i >= 0; i--) idx.unshift(back[i][idx[0]]);
    bounds = idx.map((k) => pauses[k]);
  } else if (N > 1) {
    // Pas assez de pauses (lecture d'une traite) : frontières au prorata des syllabes, sur le temps parlé.
    for (let i = 1; i < N; i++) { const f = voicedToFrame(pre, f0, f1, (S[i].syl0 / tok.total) * totalV / frameSec); bounds.push({ a: f, b: f }); }
  }
  // Chaque mot dans sa phrase : au prorata des syllabes, sur le temps parlé de la phrase.
  const times = new Array(tok.tokens.length);
  S.forEach((s, i) => {
    const fa = i === 0 ? f0 : bounds[i - 1].b, fb = i === N - 1 ? f1 : bounds[i].a;
    const v = (pre[fb] - pre[fa]);
    for (let w = s.from; w < s.to; w++) {
      const target = pre[fa] + v * (tok.tokens[w].sylIn / s.syl);
      times[w] = voicedToFrame(pre, fa, fb, target - pre[fa]) * frameSec;
    }
  });
  return times;
}

// Tranche où l'on atteint « nv » tranches parlées après fa.
function voicedToFrame(pre, fa, fb, nv) {
  const goal = pre[fa] + nv;
  let lo = fa, hi = fb;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (pre[mid + 1] <= goal) lo = mid + 1; else hi = mid; }
  // On saute le silence éventuel : le mot commence à la première tranche parlée.
  return Math.min(lo, fb);
}
