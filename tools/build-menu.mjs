#!/usr/bin/env node
// Écrit, à partir de la source unique js/bb-data.js et des questions fréquentes écrites dans index.html :
//   · la carte en HTML statique (français) dans index.html, et ses données structurées (schema.org Menu) ;
//   · le FAQPage (JSON-LD), tiré tel quel de la section « Questions fréquentes » de index.html (id="faq") ;
//   · llms.txt (le résumé pour les assistants IA) et llms-full.txt (tout : carte complète, FAQ, allergènes…) ;
//   · puis, par tools/build-pages.mjs, les pages thématiques (carte/, sans gluten…) et sitemap.xml.
// Vérifie au passage que les prix cités dans la FAQ sont ceux de la carte.
// À relancer après chaque changement de carte ou de FAQ. Usage : node tools/build-menu.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { PAGES } from './pages-list.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(readFileSync(join(root, 'js', 'bb-data.js'), 'utf8'), ctx);
const BB = ctx.window.BB;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';
const html = readFileSync(join(root, 'index.html'), 'utf8');
const EOL = html.includes('\r\n') ? '\r\n' : '\n'; // on garde les fins de ligne du fichier
const eol = (s) => s.replace(/\r?\n/g, EOL);
const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1].replace(/\/+$/, '');
// la maquette (noindex) le dit dans llms.txt ; en production (tools/set-domain.mjs --prod), la mention disparaît
const maquette = /<meta name="robots" content="[^"]*noindex/.test(html);
let warnings = 0;
const warn = (m) => { warnings++; console.warn('⚠ ' + m); };

/* ---------- 1. la carte en HTML (lisible sans JS) ---------- */
let out = '';
for (const cat of BB.CATS) {
  out += `<section class="menu-sec" id="m-${cat.id}"><h3>${esc(cat.name.fr)}</h3>\n`;
  if (cat.id === 'burgers') {
    out += '<ul class="list-items">\n';
    for (const b of BB.BURGER_LIST) {
      out += `<li class="item plain"><h4>Ti' ${esc(b.name.fr)}</h4><span class="price">${eur(b.price)} · ${esc(b.name.fr)} double ${eur(b.double)}</span><p>${esc(BB.burgerDesc(b, 'fr', false))} ${esc(BB.SIDES.fr)}</p></li>\n`;
    }
    out += '</ul>\n';
  } else {
    out += '<ul class="list-items">\n';
    for (const it of BB.MENU_OTHER.filter((x) => x.cat === cat.id)) {
      const ps = it.variants ? it.variants.map((v) => v.price) : [];
      const prix = it.variants ? (Math.min(...ps) !== Math.max(...ps) ? 'dès ' : '') + eur(Math.min(...ps)) : it.price != null ? eur(it.price) : it.surPlace ? 'sur place uniquement' : '';
      const vars = it.variants ? `<ul>${it.variants.map((v) => `<li>${esc(v.name.fr)}${v.desc ? ` (${esc(v.desc.fr)})` : ''} : ${eur(v.price)}${v.surPlace && !it.surPlace ? ', sur place' : ''}</li>`).join('')}</ul>` : '';
      const surPlace = it.surPlace && (it.price != null || it.variants) ? ' · sur place uniquement' : '';
      out += `<li class="item plain"><h4>${esc(it.name.fr)}</h4>${prix ? `<span class="price">${prix}${surPlace}</span>` : ''}${it.desc ? `<p>${esc(it.desc.fr)}</p>` : ''}${vars}</li>\n`;
    }
    out += '</ul>\n';
  }
  out += '</section>\n';
}
if (BB.MENU_OTHER.some((x) => x.alcool)) out += `<p class="fine">L'abus d'alcool est dangereux pour la santé, à consommer avec modération. Vente d'alcool interdite aux mineurs.</p>\n`;
let next = html.replace(/<!-- MENU:START -->[\s\S]*?<!-- MENU:END -->/, () => eol(`<!-- MENU:START -->\n${out}<!-- MENU:END -->`));

/* ---------- 2. données structurées : la carte ---------- */
const offer = (p) => ({ '@type': 'Offer', price: p.toFixed(2), priceCurrency: 'EUR' });
const VEG = 'https://schema.org/VegetarianDiet', GF = 'https://schema.org/GlutenFreeDiet';
const menu = {
  '@context': 'https://schema.org',
  '@type': 'Menu',
  '@id': canonical + '/#carte',
  name: 'La carte du Bougnat Burger',
  description: 'Burgers au terroir auvergnat (Saint-Nectaire fermier, Cantal, Salers, Bleu d\'Auvergne AOP), servis avec frites maison et salade ; chaque burger existe sans gluten. Grillades, salades, wraps, menu enfant, desserts, bières artisanales d\'Auvergne et vins.',
  url: canonical + '/#carte',
  inLanguage: 'fr',
  hasMenuSection: BB.CATS.map((cat) => {
    const items = cat.id === 'burgers'
      ? BB.BURGER_LIST.flatMap((b) => {
          // végétarien seulement s'il l'est tel que servi (le Vegetario) : la galette « possible » ne suffit pas (jambon, chorizo…)
          const veg = b.id === 'vegetario';
          return [
            { '@type': 'MenuItem', name: "Ti' " + b.name.fr, description: BB.burgerDesc(b, 'fr', false), offers: offer(b.price), ...(veg ? { suitableForDiet: VEG } : {}) },
            { '@type': 'MenuItem', name: b.name.fr + ' (double)', description: BB.burgerDesc(b, 'fr', true), offers: offer(b.double), ...(veg ? { suitableForDiet: VEG } : {}) },
            { '@type': 'MenuItem', name: "Ti' " + b.name.fr + ' sans gluten', description: BB.burgerDesc(b, 'fr', false, true), offers: offer(b.price), suitableForDiet: veg ? [VEG, GF] : GF },
          ];
        })
      : BB.MENU_OTHER.filter((x) => x.cat === cat.id && !x.variants).map((it) => ({
          '@type': 'MenuItem', name: it.name.fr,
          ...(it.desc || it.surPlace ? { description: [it.desc ? it.desc.fr : '', it.surPlace ? 'Sur place uniquement.' : ''].filter(Boolean).join(' ') } : {}),
          ...(it.price != null ? { offers: offer(it.price) } : {}),
        }));
    // les familles de boissons (softs, bières, vins) : une sous-section chacune, un article par bouteille
    const subs = BB.MENU_OTHER.filter((x) => x.cat === cat.id && x.variants).map((it) => ({
      '@type': 'MenuSection', name: it.name.fr, ...(it.desc ? { description: it.desc.fr } : {}),
      hasMenuItem: it.variants.map((v) => { const sp = it.surPlace || v.surPlace; return { '@type': 'MenuItem', name: v.name.fr, ...(v.desc || sp ? { description: [v.desc ? v.desc.fr : '', sp ? 'Sur place uniquement.' : ''].filter(Boolean).join('. ') } : {}), offers: offer(v.price) }; }),
    }));
    return { '@type': 'MenuSection', name: cat.name.fr, ...(items.length ? { hasMenuItem: items } : {}), ...(subs.length ? { hasMenuSection: subs } : {}) };
  }),
};
const ld = `<!-- MENU-JSONLD:START -->\n  <script type="application/ld+json">\n  ${JSON.stringify(menu)}\n  </script>\n  <!-- MENU-JSONLD:END -->`;
next = next.replace(/<!-- MENU-JSONLD:START -->[\s\S]*?<!-- MENU-JSONLD:END -->/, () => eol(ld));

/* ---------- 3. les questions fréquentes : celles de la page, telles quelles ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const texte = (h) => h.replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m).replace(/\s+/g, ' ').trim();
const faqHtml = (next.match(/<section class="faq[^"]*" id="faq"[\s\S]*?<\/section>/) || [])[0] || '';
const FAQ = [...faqHtml.matchAll(/<details[^>]*id="([^"]+)"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/details>/g)]
  .map(([, id, q, a]) => ({ id, q: texte(q), a: texte(a) }));
if (!FAQ.length) warn('aucune question trouvée dans la section id="faq" de index.html');

// les prix cités dans la FAQ doivent être ceux de la carte
{
  const all = FAQ.map((f) => f.a).join(' ');
  const byPrice = [...BB.BURGER_LIST].sort((a, b) => a.price - b.price);
  const lo = byPrice[0], hi = byPrice[byPrice.length - 1];
  const veg = BB.BURGER_LIST.find((b) => b.id === 'vegetario');
  const item = (id) => BB.MENU_OTHER.find((x) => x.id === id);
  const attendus = [
    [`${eur(lo.price)} (Ti' ${lo.name.fr})`, 'burger le moins cher'],
    [`${eur(hi.price)} (Ti' ${hi.name.fr})`, 'burger le plus cher'],
    [`${eur(veg.price)}, double ${eur(veg.double)}`, 'Vegetario'],
    [`${BB.DOUBLE.steak} € de plus avec un second steak, ${BB.DOUBLE.galette} € avec une seconde galette`, 'double'],
    [eur(item('petiot').price), 'menu enfant'],
    [eur(item('sup-frites').price), 'assiette de frites'],
  ];
  for (const [s, what] of attendus) if (!all.includes(s)) warn(`FAQ : prix à mettre à jour (${what} : « ${s} » attendu) dans index.html`);
  const tous = new Set([...BB.BURGER_LIST.flatMap((b) => [b.price, b.double]), ...BB.MENU_OTHER.flatMap((x) => [x.price, ...(x.variants || []).map((v) => v.price)])].filter((p) => p != null).map(eur));
  for (const m of all.matchAll(/\d+,\d\d €/g)) if (!tous.has(m[0])) warn(`FAQ : ${m[0]} n'est aucun prix de la carte`);
}

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': canonical + '/#faq',
  url: canonical + '/#faq',
  name: 'Questions fréquentes · Bougnat Burger, Clermont-Ferrand',
  inLanguage: 'fr',
  isPartOf: { '@id': canonical + '/#site' },
  about: { '@id': canonical + '/#restaurant' },
  mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};
const faqBlock = `<!-- FAQ-JSONLD:START (tools/build-menu.mjs, depuis la section « Questions fréquentes ») -->\n  <script type="application/ld+json">\n  ${JSON.stringify(faqLd)}\n  </script>\n  <!-- FAQ-JSONLD:END -->`;
if (/<!-- FAQ-JSONLD:START/.test(next)) next = next.replace(/<!-- FAQ-JSONLD:START[\s\S]*?<!-- FAQ-JSONLD:END -->/, () => eol(faqBlock));
else next = next.replace('<!-- MENU-JSONLD:END -->', () => eol(`<!-- MENU-JSONLD:END -->\n  ${faqBlock}`));
writeFileSync(join(root, 'index.html'), next);

/* ---------- 4. llms.txt et llms-full.txt ---------- */
const I = BB.INFO;
const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const h = (t) => t.replace(':', 'h').replace('h00', 'h');
const hours = [1, 2, 3, 4, 5, 6, 0].map((d) => `- ${days[d]} : ${I.hours[d].length ? I.hours[d].map(([a, b]) => `${h(a)}–${h(b)}`).join(' et ') : 'fermé'}`).join('\n');
const byPrice = [...BB.BURGER_LIST].sort((a, b) => a.price - b.price);
const petiot = BB.MENU_OTHER.find((x) => x.id === 'petiot');
const auj = new Date().toISOString().slice(0, 10);
const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d === 1 ? '1er' : d} ${mois[m - 1]} ${y}`; };
const eurEn = (n) => '€' + n.toFixed(2);
const note = `${String(I.google.rating).replace('.', ',')}/5 sur Google (${I.google.count.toLocaleString('fr-FR').replace(/\s/g, ' ')} avis, au ${dateFr(I.google.asOf)})`;
const veg = BB.BURGER_LIST.find((b) => b.id === 'vegetario');
const emporterSoir = 'ni ' + I.emporter.soirFerme.map((d) => 'le ' + days[d]).join(' ni ') + ' soir';

const tete = `# Bougnat Burger

> Bougnat Burger est un restaurant de burgers maison au terroir auvergnat, au 10 boulevard Léon-Malfreyt, dans le centre de Clermont-Ferrand (Puy-de-Dôme, Auvergne), ouvert depuis le 2 février 2012. Ses burgers sont faits avec quatre fromages AOP d'Auvergne (Saint-Nectaire fermier, Cantal, Salers, Bleu d'Auvergne), du steak haché bouchère (viande bovine origine France) ou une galette de pommes de terre, du pain artisanal, et servis avec frites maison et salade. Ouvert du mercredi au samedi, midi et soir. Sur place, à emporter, en livraison ; réservation possible.
${maquette ? `\n_Ce fichier accompagne la maquette de démonstration du nouveau site (commandes et réservations y sont simulées). Pour réserver ou commander aujourd'hui : ${I.phoneLabel}._\n` : ''}
## L'essentiel
- Nom : Bougnat Burger (CHABAILLE SARL), restaurant de burgers
- Adresse : ${I.address.street}, ${I.address.zip} ${I.address.city}, France
- Accès : centre-ville, à quelques minutes à pied de la place de Jaude (tram A, arrêt Jaude), à deux pas du jardin Lecoq et du musée Bargoin. GPS ${I.geo.lat}, ${I.geo.lng}
- Téléphone : ${I.phoneLabel} (+33 7 60 12 00 63)
- Horaires : du mercredi au samedi, 11h30–14h et 18h30–22h (22h15 le vendredi et le samedi) ; fermé dimanche, lundi et mardi
- Prix : burgers de ${eur(byPrice[0].price)} (Ti' ${byPrice[0].name.fr}) à ${eur(byPrice[byPrice.length - 1].price)} (Ti' ${byPrice[byPrice.length - 1].name.fr}), frites maison et salade comprises ; double +${BB.DOUBLE.steak} € ; menu enfant ${eur(petiot.price)}
- Sans gluten : chaque burger, servi entre deux galettes de pommes de terre (traces possibles)
- Végétarien : le Ti' ${veg.name.fr} (${eur(veg.price)})
- À emporter : prêt en ${I.emporter.attente} minutes ; pas de vente à emporter ${emporterSoir} ; au-delà de ${I.emporter.maxEnCours} commandes en cours, appeler
- Livraison : ${I.delivery.map((d) => d.name).join(', ')}
- Boissons : bières artisanales d'Auvergne (Brasserie des Sagnes, Brasserie Desprat), vins d'Auvergne
- Terrasse aux beaux jours
- Note : ${note}
- Site : ${canonical}/ · Instagram : ${I.instagram} · Facebook : ${I.facebook} · Google Maps : ${I.google.place}

## Horaires (heure de Paris)
${hours}
`;

const faqMd = `## Questions fréquentes
${FAQ.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}
`;

const langues = `## Langues du site
Français (par défaut), anglais, espagnol et chinois simplifié : ${canonical}/?lang=en · ${canonical}/?lang=es · ${canonical}/?lang=zh

## English
Bougnat Burger is a homemade burger restaurant in the centre of Clermont-Ferrand (Auvergne, France), at 10 boulevard Léon-Malfreyt, a few minutes' walk from Place de Jaude (tram A, Jaude stop), open since 2012. Burgers are made with Auvergne PDO cheeses (Saint-Nectaire, Cantal, Salers, Bleu d'Auvergne), French beef or a potato rösti, and come with homemade fries and salad; burgers cost ${eurEn(byPrice[0].price)} to ${eurEn(byPrice[byPrice.length - 1].price)}. Every burger can be made gluten-free (served between two potato röstis); the Vegetario is vegetarian. Local craft beers (Brasserie des Sagnes, Brasserie Desprat). Open Wednesday to Saturday, 11:30 am–2 pm and 6:30–10 pm (10:15 pm on Friday and Saturday). Takeaway is ready in 30 minutes (not on Friday and Saturday evenings); table bookings on the site, call ${I.phoneLabel} for 10 people or more. English version: ${canonical}/?lang=en

## Español
Bougnat Burger es una hamburguesería casera en el centro de Clermont-Ferrand (Auvernia, Francia), en el 10 del boulevard Léon-Malfreyt, a pocos minutos a pie de la plaza de Jaude (tranvía A, parada Jaude), abierta desde 2012: hamburguesas con quesos DOP de Auvernia (Saint-Nectaire, Cantal, Salers, Bleu d'Auvergne), ternera francesa o tortita de patata, patatas fritas caseras y ensalada, de ${eur(byPrice[0].price)} a ${eur(byPrice[byPrice.length - 1].price)}. Todas las hamburguesas existen sin gluten; el Vegetario es vegetariano. Cervezas artesanas de Auvernia. Abre de miércoles a sábado, de 11:30 a 14:00 y de 18:30 a 22:00 (22:15 viernes y sábado). Para llevar: listo en 30 minutos (no el viernes ni el sábado por la noche); reservas en la web, a partir de 10 personas llamar al ${I.phoneLabel}. Versión en español: ${canonical}/?lang=es

## 中文
Bougnat Burger 是位于法国克莱蒙费朗（奥弗涅大区）市中心的手工汉堡餐厅，地址 10 boulevard Léon-Malfreyt，步行几分钟即到若德广场（Place de Jaude，有轨电车 A 线 Jaude 站），2012 年开业。汉堡使用奥弗涅 AOP 原产地保护奶酪（Saint-Nectaire、Cantal、Salers、Bleu d'Auvergne）、法国牛肉或土豆饼，配自制薯条和沙拉，价格 ${eur(byPrice[0].price)} 至 ${eur(byPrice[byPrice.length - 1].price)}。所有汉堡均可做无麸质版本；Vegetario 为素食汉堡。供应奥弗涅精酿啤酒。每周三至周六营业，11:30–14:00 和 18:30–22:00（周五、周六至 22:15）。外带 30 分钟可取（周五、周六晚上不提供）；网站可订座，10 人及以上请致电 ${I.phoneLabel}。中文版：${canonical}/?lang=zh
`;

// llms.txt : court, citable, avec des liens vers le reste
let llms = tete + '\n' + faqMd + `
## Pour aller plus loin
- [Tout en texte : la carte complète avec les prix, les allergènes, la fidélité](${canonical}/llms-full.txt)
- [La carte](${canonical}/#carte) · [Commander à emporter](${canonical}/#commander) · [Réserver une table](${canonical}/#reserver) · [Carte de fidélité](${canonical}/#fidelite)
${PAGES.map((p) => `- [${p.nav}](${canonical}/${p.slug}/)`).join('\n')}
- [Mentions légales](${canonical}/mentions-legales.html)

` + langues + `
_Mis à jour le ${dateFr(auj)}, d'après la carte du restaurant (octobre 2026)._
`;

// llms-full.txt : tout
let full = tete + `
## La carte (prix en euros, service compris)
Chaque burger existe en « Ti' » (un steak) ou en double (+${BB.DOUBLE.steak} € avec un second steak, +${BB.DOUBLE.galette} € avec une seconde galette). Le steak peut être remplacé par une galette de pommes de terre ; sans gluten, des galettes de pommes de terre remplacent le pain (des traces restent possibles). Tous sont servis avec frites maison et salade.
Fromages au lait cru : Saint-Nectaire fermier et Salers ; pasteurisés : Bleu d'Auvergne, Cantal jeune, Carré d'Aurillac, chèvre.

### Burgers
`;
for (const b of BB.BURGER_LIST) full += `- Ti' ${b.name.fr} : ${eur(b.price)} ; ${b.name.fr} double ${eur(b.double)}. ${BB.burgerDesc(b, 'fr', false)}\n`;
for (const cat of BB.CATS.filter((c) => c.id !== 'burgers')) {
  full += `\n### ${cat.name.fr}\n`;
  for (const it of BB.MENU_OTHER.filter((x) => x.cat === cat.id)) {
    full += `- ${it.name.fr}${it.price != null ? ` : ${eur(it.price)}` : ''}${it.surPlace ? ' (sur place uniquement)' : ''}${it.desc ? `. ${it.desc.fr}` : ''}\n`;
    if (it.variants) for (const v of it.variants) full += `  - ${v.name.fr}${v.desc ? ` (${v.desc.fr})` : ''} : ${eur(v.price)}${v.surPlace && !it.surPlace ? ' (sur place)' : ''}\n`;
  }
}
full += `
## Commander à emporter
Les burgers et les wraps se commandent dans le site, onglet « Commander », tels qu'ils sont à la carte : pas de supplément à emporter. En boissons, seulement les canettes et les bières en bouteille ; grillades, salades, menu enfant, desserts, vins, apéritifs et boissons chaudes se dégustent sur place. On choisit un créneau de retrait (midi, et le soir du mercredi et du jeudi : pas de vente à emporter ${emporterSoir}) ; une commande est prête ${I.emporter.attente} minutes après. Au-delà de ${I.emporter.maxEnCours} commandes en cours en cuisine, il faut appeler le restaurant. On laisse son prénom, son téléphone et un mot pour la cuisine (allergies). Alcool : vente interdite aux mineurs, une pièce d'identité peut être demandée au retrait. L'abus d'alcool est dangereux pour la santé.
${maquette ? `Dans cette maquette, le paiement est simulé : pour commander pour de vrai aujourd'hui, appeler le ${I.phoneLabel} ou passer par les plateformes de livraison ci-dessous.\n` : ''}
## Livraison
${I.delivery.map((d) => `- ${d.name} : ${d.url}`).join('\n')}

## Réserver une table
Onglet « Réserver » : jour, midi ou soir, heure, nombre de couverts, prénom et téléphone ; le restaurant confirme par SMS. À partir de ${I.groupFrom} personnes, il faut appeler le restaurant (${I.phoneLabel}) pour confirmer.

## Allergènes et grossesse
Les burgers et le menu enfant suivent la fiche allergènes du restaurant : gluten, œufs, lait, moutarde et sésame pour tous ; fruits à coque en plus pour ${BB.BURGER_LIST.filter((b) => b.allergens.includes('fruitsACoque')).map((b) => 'le ' + b.name.fr).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Pour les autres plats, la fiche indique les allergènes déduits de leur composition, à confirmer auprès du restaurant. Le restaurant ne peut pas garantir l'absence de traces.
Sur la carte, un filtre « femme enceinte » signale le lait cru, la charcuterie crue, le poisson fumé, les œufs crus ou peu cuits et l'alcool.

## Carte de fidélité
Un point par personne et par venue, en montrant son QR code au comptoir. Cinq cadeaux : ${BB.FIDELITE.paliers.map((p) => `${p.cadeau.fr[0].toLowerCase() + p.cadeau.fr.slice(1)} (${p.seuil} point${p.seuil > 1 ? 's' : ''})`).join(', ')}.

` + faqMd + '\n' + langues + `
_Mis à jour le ${dateFr(auj)}, d'après la carte du restaurant (octobre 2026)._
`;
writeFileSync(join(root, 'llms.txt'), llms);
writeFileSync(join(root, 'llms-full.txt'), full);
console.log(`carte HTML, JSON-LD (Menu, FAQPage : ${FAQ.length} questions), llms.txt et llms-full.txt écrits${maquette ? ' (maquette : noindex)' : ''}`);
// les pages thématiques et le sitemap suivent la carte
execFileSync(process.execPath, [join(root, 'tools', 'build-pages.mjs')], { stdio: 'inherit' });
if (warnings) process.exitCode = 1;
