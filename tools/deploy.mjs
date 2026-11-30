#!/usr/bin/env node
// Publie Lunoo depuis votre ordinateur, sans GitHub Actions :
//   1. stockage R2 des voix (création + effacement après 14 jours)
//   2. relais « boîte aux lettres » (Cloudflare Worker, dossier relay/)
//   3. site Lunoo sur Cloudflare Pages, avec l'adresse du relais branchée
//
// Prérequis : Node.js 20 ou plus, et un fichier .env à la racine du dépôt (jamais commité) :
//   CLOUDFLARE_API_TOKEN=...
//   CLOUDFLARE_ACCOUNT_ID=...
//
// Utilisation :   node tools/deploy.mjs          (tout publier)
//                 node tools/deploy.mjs --site   (seulement le site, relais inchangé)
//                 node tools/deploy.mjs --dry    (préparer le site dans .deploy/ sans rien publier)

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUCKET = 'lunoo-voix';
const WORKER = 'lunoo-relay';
const PAGES_PROJECT = 'lunoo';
const SITE_FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'fonts', 'icons', 'assets'];
const OUT = path.join(ROOT, '.deploy', 'site');

const args = new Set(process.argv.slice(2));
const DRY = args.has('--dry');
const SITE_ONLY = args.has('--site');

// ---------- .env ----------
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;

const step = (t) => console.log(`\n▶ ${t}`);
const fail = (t) => { console.error(`\n✖ ${t}`); process.exit(1); };

if (Number(process.versions.node.split('.')[0]) < 20) fail('Node.js 20 ou plus est nécessaire.');
if (!DRY && (!TOKEN || !ACCOUNT)) fail('Il manque CLOUDFLARE_API_TOKEN ou CLOUDFLARE_ACCOUNT_ID dans le fichier .env à la racine du dépôt.');

// ---------- API Cloudflare ----------
async function api(method, url, body) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}${url}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok && data.success !== false, data };
}
const errors = (r) => (r.data.errors || []).map((e) => `${e.code} ${e.message}`).join(' ; ') || `HTTP ${r.status}`;

function wrangler(argv, cwd) {
  const r = spawnSync('npx', ['--yes', 'wrangler@4', ...argv], {
    cwd, stdio: 'inherit', shell: process.platform === 'win32',
    env: { ...process.env, CLOUDFLARE_API_TOKEN: TOKEN, CLOUDFLARE_ACCOUNT_ID: ACCOUNT },
  });
  if (r.status !== 0) fail(`La commande wrangler ${argv[0]} a échoué (voir ci-dessus).`);
}

// ---------- Étapes ----------
async function checkToken() {
  step('Vérification du jeton Cloudflare');
  const r = await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', { headers: { Authorization: `Bearer ${TOKEN}` } });
  const d = await r.json().catch(() => ({}));
  if (!d.success) fail('Jeton refusé par Cloudflare. Vérifiez CLOUDFLARE_API_TOKEN dans .env.');
  console.log('  jeton valide');
}

async function setupBucket() {
  step(`Stockage R2 « ${BUCKET} »`);
  const c = await api('POST', '/r2/buckets', { name: BUCKET });
  if (c.ok) console.log('  créé');
  else if (/already exists|10004/i.test(errors(c))) console.log('  existe déjà');
  else fail(`Création du stockage impossible : ${errors(c)}\n  R2 est-il activé sur le compte ? Le jeton a-t-il « Workers R2 Storage : Edit » ?`);
  // Seules les histoires (b/…) expirent : les marqueurs « lien désactivé » (closed/…) restent.
  const l = await api('PUT', `/r2/buckets/${BUCKET}/lifecycle`, {
    rules: [{ id: 'efface-14j', enabled: true, conditions: { prefix: 'b/' }, deleteObjectsTransition: { condition: { type: 'Age', maxAge: 14 * 86400 } } }],
  });
  if (!l.ok) fail(`Règle d'effacement impossible : ${errors(l)}`);
  console.log('  effacement automatique après 14 jours : ok');
}

async function setupPagesProject() {
  step(`Projet Cloudflare Pages « ${PAGES_PROJECT} »`);
  let p = await api('GET', `/pages/projects/${PAGES_PROJECT}`);
  if (!p.ok) {
    p = await api('POST', '/pages/projects', { name: PAGES_PROJECT, production_branch: 'main' });
    if (!p.ok) fail(`Création du projet Pages impossible : ${errors(p)}\n  Le jeton a-t-il « Cloudflare Pages : Edit » ?`);
    console.log('  créé');
  } else console.log('  existe déjà');
  return `https://${p.data.result.subdomain}`;
}

async function deployRelay(siteUrl) {
  step(`Relais « ${WORKER} »`);
  const origins = [siteUrl, 'https://gregoirekarydes.github.io'].join(',');
  wrangler(['deploy', '--var', `ALLOWED_ORIGINS:${origins}`], path.join(ROOT, 'relay'));
  const s = await api('GET', '/workers/subdomain');
  const sub = s.ok && s.data.result && s.data.result.subdomain;
  if (!sub) fail('Sous-domaine workers.dev introuvable : ouvrez une fois « Workers & Pages » dans le tableau de bord Cloudflare.');
  const url = `https://${WORKER}.${sub}.workers.dev`;
  const ping = await fetch(`${url}/box/x`, { method: 'OPTIONS' }).catch(() => null);
  console.log(`  ${url} ${ping ? `(répond : HTTP ${ping.status})` : '(pas encore joignable : cela peut prendre une minute)'}`);
  return url;
}

async function currentRelayUrl() {
  const s = await api('GET', '/workers/subdomain');
  const sub = s.ok && s.data.result && s.data.result.subdomain;
  return sub ? `https://${WORKER}.${sub}.workers.dev` : '';
}

function buildSite(relayUrl) {
  step('Préparation du site');
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of SITE_FILES) fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
  // Le numéro affiché dans l'appli (js/update.js) doit suivre celui du cache hors ligne (sw.js).
  const swV = (/const VERSION = 'lunoo-v([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')) || [])[1];
  const appV = (/APP_VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'js', 'update.js'), 'utf8')) || [])[1];
  if (swV !== appV) console.log(`  ⚠ versions différentes : sw.js ${swV} / js/update.js ${appV}`);
  else console.log(`  version ${appV}`);
  // Vrais sons (facultatifs) : la liste des fichiers déposés dans assets/sons/ est écrite dans sons.json.
  const sonsDir = path.join(OUT, 'assets', 'sons');
  fs.mkdirSync(sonsDir, { recursive: true });
  const sons = fs.readdirSync(sonsDir).filter((f) => /^(amb-|fx-|generique|fin)[a-z0-9-]*\.mp3$/.test(f)).sort();
  fs.writeFileSync(path.join(sonsDir, 'sons.json'), JSON.stringify(sons));
  console.log(`  ${sons.length} vrai(s) son(s) dans assets/sons`);
  let tagSrc = sons.map((f) => f + ':' + fs.statSync(path.join(sonsDir, f)).size).join(',');
  if (relayUrl) {
    const boite = path.join(OUT, 'js', 'boite.js');
    const src = fs.readFileSync(boite, 'utf8').replace(/^export const RELAY_URL = '.*';/m, `export const RELAY_URL = '${relayUrl}';`);
    if (!src.includes(`RELAY_URL = '${relayUrl}'`)) fail('RELAY_URL introuvable dans js/boite.js');
    fs.writeFileSync(boite, src);
    tagSrc += '|' + relayUrl;
    console.log(`  boîte aux lettres branchée sur ${relayUrl}`);
  }
  // Nouvelle version du cache hors ligne quand le relais ou les sons changent : les tablettes la récupèrent.
  if (tagSrc) {
    const sw = path.join(OUT, 'sw.js');
    const tag = crypto.createHash('md5').update(tagSrc).digest('hex').slice(0, 6);
    fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/^const VERSION = '(.*)';/m, `const VERSION = '$1-r${tag}';`));
  }
  console.log(`  prêt dans ${path.relative(ROOT, OUT)}`);
}

// ---------- Programme ----------
(async () => {
  if (DRY) { buildSite(process.env.RELAY_URL || ''); return; }
  await checkToken();
  const siteUrl = await setupPagesProject();
  let relayUrl;
  if (SITE_ONLY) relayUrl = await currentRelayUrl();
  else { await setupBucket(); relayUrl = await deployRelay(siteUrl); }
  buildSite(relayUrl);
  step('Publication du site');
  wrangler(['pages', 'deploy', OUT, '--project-name', PAGES_PROJECT, '--branch', 'main', '--commit-dirty=true'], ROOT);
  console.log(`\n✔ Terminé.\n  Site Lunoo : ${siteUrl}\n  Relais     : ${relayUrl}\n`);
})().catch((e) => fail(e.message || String(e)));
