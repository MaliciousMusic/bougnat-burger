#!/usr/bin/env node
// Remplace l'adresse du site dans tous les fichiers SEO (canonical, hreflang, Open Graph, JSON-LD, sitemap, robots,
// llms.txt, llms-full.txt, manifest).
// Usage : node tools/set-domain.mjs https://www.bougnatburger.fr --prod   (mise en ligne : indexation ouverte)
//         node tools/set-domain.mjs https://utilisateur.github.io/bougnat-burger   (une autre maquette : reste en noindex)
// --prod : la balise robots de index.html passe à « index, follow, max-image-preview:large », puis
//          node tools/build-menu.mjs régénère llms.txt et llms-full.txt sans la mention de maquette.
//          (À ne lancer qu'une fois les commandes, les paiements et les réservations réels.)

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const prod = args.includes('--prod');
const next = (args.find((a) => !a.startsWith('--')) || '').replace(/\/+$/, '');
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[a-z0-9._-]+)*$/i.test(next)) {
  console.error('Usage : node tools/set-domain.mjs https://www.mon-domaine.fr [--prod]');
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['index.html', 'robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'mentions-legales.html', 'manifest.webmanifest'];
const canonical = (readFileSync(join(root, 'index.html'), 'utf8').match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
if (!canonical) {
  console.error('Adresse actuelle introuvable (balise canonical de index.html).');
  process.exit(1);
}
const current = canonical.replace(/\/+$/, '');

let total = 0;
for (const f of FILES) {
  const p = join(root, f);
  let src;
  try { src = readFileSync(p, 'utf8'); } catch { continue; }
  const count = src.split(current).length - 1;
  if (count) {
    writeFileSync(p, src.split(current).join(next));
    total += count;
    console.log(`${f} : ${count} remplacement(s)`);
  }
}
console.log(`${current} → ${next} (${total} remplacement(s))`);

if (prod) {
  const p = join(root, 'index.html');
  const src = readFileSync(p, 'utf8');
  const out = src.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="index, follow, max-image-preview:large">');
  writeFileSync(p, out);
  console.log(out !== src ? 'index.html : indexation ouverte (index, follow)' : 'index.html : balise robots déjà ouverte');
} else if (!/github\.io/.test(next)) {
  console.warn('Rappel : la page reste en noindex. À la mise en ligne réelle, relancer avec --prod.');
}
// llms.txt et llms-full.txt suivent la balise robots (mention de maquette ou non)
try { execFileSync(process.execPath, [join(root, 'tools', 'build-menu.mjs')], { stdio: 'inherit' }); }
catch (e) { console.warn('À relancer : node tools/build-menu.mjs'); }
// le QR code du décor pour ordinateur mène à la nouvelle adresse
try { execFileSync('python', [join(root, 'tools', 'render-qr.py')], { stdio: 'inherit' }); }
catch (e) { console.warn('QR code à refaire : python tools/render-qr.py'); }
