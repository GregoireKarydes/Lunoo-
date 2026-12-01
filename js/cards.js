// Les « images » des histoires « Apprendre » : grandes, lisibles de loin, dessinées par l'appli (pas de fichier).
// emoji + mot (+ mot étranger), couleur, forme, main (doigt montré), nombre, lettre, opération.
// Code lu par Safari 12 : pas de ?. ni ??.
const FLAGS = { en: '🇬🇧', es: '🇪🇸' };
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function shapeSVG(shape, color, size) {
  const f = `fill="${color}"`;
  const d = {
    cercle: `<circle cx="50" cy="50" r="40" ${f}/>`,
    carre: `<rect x="14" y="14" width="72" height="72" rx="6" ${f}/>`,
    rectangle: `<rect x="6" y="26" width="88" height="48" rx="6" ${f}/>`,
    triangle: `<path d="M50 10 L92 86 L8 86 Z" ${f} stroke-linejoin="round"/>`,
    etoile: `<path d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 71 L22 92 L33 58 L5 38 L39 38 Z" ${f}/>`,
    coeur: `<path d="M50 88 C10 60 6 36 22 22 C34 12 46 18 50 28 C54 18 66 12 78 22 C94 36 90 60 50 88 Z" ${f}/>`,
  }[shape] || '';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${d}</svg>`;
}

// Une main ouverte ; f = 0 (pouce) à 4 (petit doigt), ou 'all' : le doigt montré est coloré.
function handSVG(f, size) {
  const skin = '#F6C9A6', on = '#F5A623', line = '#C98B66';
  const fingers = [
    [22, 58, 15, 34, -38], // pouce
    [36, 14, 15, 46, -8],
    [53, 8, 15, 50, 0],
    [70, 14, 15, 46, 8],
    [84, 30, 13, 36, 18], // petit doigt
  ];
  const fg = fingers.map(([x, y, w, h, rot], i) => {
    const lit = f === 'all' || f === i;
    return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="${lit ? on : skin}" stroke="${line}" stroke-width="1.5" transform="rotate(${rot} ${x} ${y + h})"/>`;
  }).join('');
  return `<svg viewBox="0 0 110 120" width="${size}" height="${size}" aria-hidden="true">${fg}<rect x="30" y="54" width="62" height="56" rx="24" fill="${skin}" stroke="${line}" stroke-width="1.5"/></svg>`;
}

const repeat = (e, n, max = 20) => Array.from({ length: Math.min(n, max) }, () => `<span>${e}</span>`).join('');
const opResult = (c) => (c.op === '+' ? c.a + c.b : c.op === '−' ? c.a - c.b : c.a * c.b);

/** HTML d'une image. size : 'big' (écran de l'enfant) ou 'small' (studio, liste). */
export function renderCard(c, size = 'big') {
  if (!c) return '';
  const big = size === 'big';
  const px = big ? 220 : 64;
  const word = c.t ? `<strong class="lc-t">${esc(c.t)}</strong>` : '';
  const sub = c.sub ? `<span class="lc-sub">${c.lang ? FLAGS[c.lang] + ' ' : ''}${esc(c.sub)}</span>` : '';
  let art = '';
  switch (c.kind) {
    case 'color': art = `<span class="lc-color" style="background:${c.color};width:${px}px;height:${px}px"></span>`; break;
    case 'shape': art = shapeSVG(c.shape, c.color, px); break;
    case 'hand': art = handSVG(c.f, px); break;
    case 'number': art = `<span class="lc-num">${c.n}</span><span class="lc-dots">${repeat(c.e || '●', c.n)}</span>`; break;
    case 'letter': art = `<span class="lc-letter">${esc(c.letter)}<small>${esc(c.letter.toLowerCase())}</small></span>${c.e ? `<span class="lc-emoji sm">${c.e}</span>` : ''}`; break;
    case 'op': {
      const res = c.res ? opResult(c) : '?';
      const groups = c.op === '×'
        ? Array.from({ length: Math.min(c.a, 6) }, () => `<span class="lc-group">${repeat(c.e, c.b, 10)}</span>`).join('')
        : `<span class="lc-group">${repeat(c.e, c.a, 10)}</span><span class="lc-opsign">${c.op}</span><span class="lc-group ${c.op === '−' ? 'gone' : ''}">${repeat(c.e, c.b, 10)}</span>`;
      art = `<span class="lc-op">${c.a} ${c.op} ${c.b} = <b class="${c.res ? 'ok' : ''}">${res}</b></span>${big ? `<span class="lc-groups">${groups}</span>` : ''}`;
      break;
    }
    default: art = `<span class="lc-emoji">${c.e || '⭐'}</span>`;
  }
  return `<div class="lcard ${big ? 'big' : 'small'} lc-${c.kind || 'emoji'}">${art}${word}${sub}</div>`;
}
