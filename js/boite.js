// Boîte aux lettres des voix : le proche dépose une histoire chiffrée, la tablette la relève.
// Le relais (dossier relay/) ne voit jamais une voix en clair : la clé AES reste dans le lien, après le #.
// Code lu aussi par Safari 12 : pas de ?. ni ??.

// Adresse du relais Cloudflare (voir relay/README.md). Vide = boîte désactivée, on garde l'envoi de fichier.
export const RELAY_URL = '';

export const relayOn = () => !!RELAY_URL && !!(window.crypto && window.crypto.subtle);

// ---------- Outils ----------

function b64u(bytes) {
  let s = '';
  for (let k = 0; k < bytes.length; k++) s += String.fromCharCode(bytes[k]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64u(str) {
  const s = atob(String(str).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
  const out = new Uint8Array(s.length);
  for (let k = 0; k < s.length; k++) out[k] = s.charCodeAt(k);
  return out;
}
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const enc = (t) => new TextEncoder().encode(t);
const dec = (b) => new TextDecoder().decode(b);

async function sha256(bytes) { return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)); }
function aesKey(keyB64) { return crypto.subtle.importKey('raw', unb64u(keyB64), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']); }

async function encrypt(keyB64, bytes) {
  const iv = randomBytes(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(keyB64), bytes));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv, 0); out.set(ct, 12);
  return out;
}
async function decrypt(keyB64, bytes) {
  const b = new Uint8Array(bytes);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await aesKey(keyB64), b.subarray(12));
  return new Uint8Array(plain);
}

// ---------- Côté tablette ----------

/** Crée une boîte : { s: secret (reste sur la tablette), id: public, k: clé de chiffrement }. */
export async function newBox() {
  const s = b64u(randomBytes(32));
  const id = b64u(await sha256(enc(s)));
  return { s, id, k: b64u(randomBytes(32)), date: new Date().toISOString() };
}

async function call(method, box, item) {
  const res = await fetch(`${RELAY_URL}/box/${box.id}${item ? '/' + item : ''}`, { method, headers: { 'X-Lunoo-Secret': box.s }, cache: 'no-store' });
  if (!res.ok) throw new Error(res.status === 403 ? 'Boîte inconnue du relais' : 'Le relais ne répond pas (' + res.status + ')');
  return res;
}

/** Liste des histoires en attente, avec leur résumé déchiffré (voix, titre…). */
export async function listBox(box) {
  const data = await (await call('GET', box)).json();
  const out = [];
  for (const it of data.items || []) {
    let meta = {};
    try { meta = JSON.parse(dec(await decrypt(box.k, unb64u(it.meta)))); } catch (e) { meta = { broken: true }; }
    out.push({ item: it.item, size: it.size, date: it.date, meta });
  }
  return out;
}

/** Télécharge et déchiffre une histoire : renvoie le contenu du fichier voix (JSON en texte). */
export async function fetchItem(box, item) {
  const buf = await (await call('GET', box, item)).arrayBuffer();
  return dec(await decrypt(box.k, buf));
}

export async function deleteItem(box, item) { await call('DELETE', box, item); }

/** Ferme la boîte : les anciens liens ne marchent plus. */
export async function closeBox(box) { await call('DELETE', box); }

// ---------- Côté téléphone du proche ----------

/**
 * Chiffre et dépose une histoire. onProgress(0..1) pendant l'envoi.
 * Erreurs possibles (e.code) : 'closed' (lien désactivé), 'full', 'too-big', 'network'.
 */
export async function sendToBox(boxId, keyB64, text, meta, onProgress) {
  const body = await encrypt(keyB64, enc(text));
  const m = b64u(await encrypt(keyB64, enc(JSON.stringify(meta))));
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('PUT', `${RELAY_URL}/box/${boxId}`);
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.setRequestHeader('X-Lunoo-Meta', m);
    if (x.upload && onProgress) x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) return resolve();
      let code = 'network';
      try { code = JSON.parse(x.responseText).error || code; } catch (e) { /* ignoré */ }
      const err = new Error(code); err.code = code; reject(err);
    };
    x.onerror = () => { const err = new Error('network'); err.code = 'network'; reject(err); };
    x.send(body);
  });
}
