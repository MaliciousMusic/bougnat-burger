#!/usr/bin/env node
// Prévient Bing (et Yandex, Seznam, Naver : le protocole IndexNow est partagé) que les pages du site ont changé :
// elles sont explorées en quelques minutes au lieu de quelques jours. Google n'utilise pas IndexNow (pour lui :
// le sitemap, envoyé une fois dans la Search Console).
// La clé est le fichier <clé>.txt à la racine du site (il doit être publié avec lui).
// Usage, APRÈS la mise en ligne (le site doit déjà répondre à son adresse) :
//   node tools/indexnow.mjs            (toutes les adresses du sitemap)
//   node tools/indexnow.mjs /carte/    (seulement ces pages)
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const key = (readdirSync(root).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)) || '').replace('.txt', '');
if (!key) { console.error('Clé IndexNow introuvable (<32 caractères hexadécimaux>.txt à la racine).'); process.exit(1); }
const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const site = new URL(urls[0]);
if (/github\.io$/.test(site.host)) { console.error('Le sitemap pointe encore vers GitHub Pages : lancer d\'abord tools/set-domain.mjs.'); process.exit(1); }
const html = readFileSync(join(root, 'index.html'), 'utf8');
if (/<meta name="robots" content="[^"]*noindex/.test(html)) console.warn('⚠ La page est encore en noindex : les moteurs la verront, mais ne la classeront pas.');
const only = process.argv.slice(2);
const list = only.length ? only.map((p) => new URL(p, site.origin).href) : urls;
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: site.host, key, keyLocation: `${site.origin}/${key}.txt`, urlList: list }),
});
console.log(`IndexNow : ${res.status} ${res.statusText} · ${list.length} adresse(s)`);
if (res.status >= 400) console.log(await res.text());
