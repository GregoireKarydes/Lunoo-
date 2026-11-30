// Lunoo — boîte aux lettres des voix (Cloudflare Worker + R2).
//
// Le relais ne voit JAMAIS une voix en clair : le téléphone du proche chiffre l'histoire (AES-GCM)
// avec une clé qui reste dans le lien (après le #, jamais envoyée au serveur).
//
// Une boîte = un identifiant public `id` (dans le lien du proche) et un secret `s` (gardé par la tablette),
// avec id = base64url(SHA-256(s)). Aucune base de données : le serveur vérifie juste le hachage.
//
//   PUT    /box/:id          déposer une histoire chiffrée (en-tête X-Lunoo-Meta : petit résumé chiffré)
//   GET    /box/:id          lister la boîte              (en-tête X-Lunoo-Secret)
//   GET    /box/:id/:item    télécharger une histoire     (en-tête X-Lunoo-Secret)
//   DELETE /box/:id/:item    supprimer une histoire       (en-tête X-Lunoo-Secret)
//   DELETE /box/:id          fermer la boîte : l'ancien lien ne marche plus (en-tête X-Lunoo-Secret)

const MAX_BYTES = 80 * 1024 * 1024;   // une histoire de 10 min en WAV fait environ 35 Mo
const MAX_ITEMS = 20;                 // histoires en attente par boîte
const MAX_META = 2000;                // caractères
const KEEP_DAYS = 14;                 // les histoires jamais relevées sont effacées
const ID_RE = /^[A-Za-z0-9_-]{43}$/;
const ITEM_RE = /^[0-9]{13}-[a-z0-9]{8}$/;

export default {
  async fetch(req, env) {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      const res = await route(req, env);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (e) {
      return json({ error: 'Erreur du relais' }, 500, cors);
    }
  },
};

async function route(req, env) {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean);
  if (parts[0] !== 'box' || !ID_RE.test(parts[1] || '')) return json({ error: 'Introuvable' }, 404);
  const id = parts[1];
  const item = parts[2];
  if (item && !ITEM_RE.test(item)) return json({ error: 'Introuvable' }, 404);
  const prefix = `b/${id}/`;

  // ---- Dépôt par le proche (le lien suffit) ----
  if (req.method === 'PUT' && !item) {
    if (await env.BOXES.head(`closed/${id}`)) return json({ error: 'closed' }, 410);
    const len = Number(req.headers.get('Content-Length') || 0);
    if (!len || len > MAX_BYTES) return json({ error: 'too-big' }, 413);
    const meta = req.headers.get('X-Lunoo-Meta') || '';
    if (meta.length > MAX_META || !/^[A-Za-z0-9_-]*$/.test(meta)) return json({ error: 'bad-meta' }, 400);
    const list = await env.BOXES.list({ prefix, limit: MAX_ITEMS + 1 });
    if (list.objects.length >= MAX_ITEMS) return json({ error: 'full' }, 429);
    const name = `${Date.now()}-${rand()}`;
    await env.BOXES.put(prefix + name, req.body, { customMetadata: { m: meta } });
    return json({ ok: true, item: name }, 201);
  }

  // ---- Tout le reste : réservé à la tablette ----
  if (!(await ownsBox(req, id))) return json({ error: 'forbidden' }, 403);

  if (req.method === 'GET' && !item) {
    const list = await env.BOXES.list({ prefix, limit: 100, include: ['customMetadata'] });
    const old = Date.now() - KEEP_DAYS * 86400000;
    const items = [];
    for (const o of list.objects) {
      const name = o.key.slice(prefix.length);
      if (Number(name.split('-')[0]) < old) { await env.BOXES.delete(o.key); continue; }
      items.push({ item: name, size: o.size, date: Number(name.split('-')[0]), meta: (o.customMetadata || {}).m || '' });
    }
    return json({ items });
  }
  if (req.method === 'GET' && item) {
    const obj = await env.BOXES.get(prefix + item);
    if (!obj) return json({ error: 'Introuvable' }, 404);
    return new Response(obj.body, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(obj.size) } });
  }
  if (req.method === 'DELETE' && item) {
    await env.BOXES.delete(prefix + item);
    return json({ ok: true });
  }
  if (req.method === 'DELETE' && !item) {
    const list = await env.BOXES.list({ prefix, limit: 100 });
    if (list.objects.length) await env.BOXES.delete(list.objects.map((o) => o.key));
    await env.BOXES.put(`closed/${id}`, '1');
    return json({ ok: true });
  }
  return json({ error: 'Méthode non prise en charge' }, 405);
}

async function ownsBox(req, id) {
  const secret = req.headers.get('X-Lunoo-Secret') || '';
  if (!secret || secret.length > 100) return false;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
  return b64u(hash) === id;
}

function corsHeaders(req, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const origin = (req.headers.get('Origin') || '').toLowerCase();
  const ok = allowed.includes('*') || allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? (origin || '*') : allowed[0],
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Lunoo-Meta, X-Lunoo-Secret',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

function rand() {
  const a = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(a, (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
}

function b64u(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
