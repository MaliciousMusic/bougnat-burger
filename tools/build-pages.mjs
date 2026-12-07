#!/usr/bin/env node
// Écrit les pages thématiques (HTML statique, lisible sans JavaScript par Google, Bing et les robots des assistants IA,
// qui pour la plupart n'exécutent pas le JavaScript) et le sitemap. Une page = une intention de recherche, avec un vrai
// contenu tiré de la source unique js/bb-data.js (prix, compositions, allergènes, horaires) : pas de page « porte ».
//   carte/                                         « carte bougnat burger », « prix burger clermont »
//   burger-auvergnat-saint-nectaire/               « burger auvergnat », « burger saint-nectaire », « burger bleu d'auvergne »
//   burger-sans-gluten-clermont-ferrand/           « burger sans gluten clermont »
//   burger-vegetarien-clermont-ferrand/            « burger végétarien clermont »
//   burger-a-emporter-livraison-clermont-ferrand/  « burger à emporter / livraison clermont »
// L'adresse du site et la balise robots (noindex de la maquette) sont celles de index.html : tools/set-domain.mjs
// relance ce script. À relancer après chaque changement de carte (tools/build-menu.mjs le fait). Usage : node tools/build-pages.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { PAGES } from './pages-list.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(readFileSync(join(root, 'js', 'bb-data.js'), 'utf8'), ctx);
const BB = ctx.window.BB;
const I = BB.INFO;

const index = readFileSync(join(root, 'index.html'), 'utf8');
const canonical = (index.match(/<link rel="canonical" href="([^"]+)"/) || [])[1].replace(/\/+$/, '');
const robots = (index.match(/<meta name="robots" content="([^"]*)">/) || [])[1] || 'noindex, nofollow';
const maquette = /noindex/.test(robots);
const stamp = (index.match(/css\/bougnat\.css\?v=(\d+)/) || [])[1] || '1';
const auj = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';
const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d === 1 ? '1er' : d} ${mois[m - 1]} ${y}`; };
const h = (t) => t.replace(':', 'h').replace('h00', 'h');
const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const liste = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]);
const ti = (b) => "Ti' " + b.name.fr;
const allergenes = (it, sg) => BB.allergens(it, sg).map((k) => BB.ALLERGEN_LABELS[k].fr);
const B = Object.fromEntries(BB.BURGER_LIST.map((b) => [b.id, b]));
const byPrice = [...BB.BURGER_LIST].sort((a, b) => a.price - b.price);
const minP = byPrice[0], maxP = byPrice[byPrice.length - 1];
const petiot = BB.MENU_OTHER.find((x) => x.id === 'petiot');
const sansViande = BB.BURGER_LIST.filter((b) => !b.ings.some((k) => BB.VIANDES.includes(k)));
const fermeSoir = I.emporter.soirFerme.map((d) => jours[d]);
const url = (slug) => `${canonical}/${slug ? slug + '/' : ''}`;

/* ---------- les morceaux communs ---------- */
const horairesTable = `<table class="pg-hours"><caption>Horaires (heure de Paris)</caption><tbody>${[3, 4, 5, 6, 0, 1, 2].map((d) => `<tr><th scope="row">${jours[d]}</th><td>${I.hours[d].length ? I.hours[d].map(([a, b]) => `${h(a)}–${h(b)}`).join(' · ') : 'fermé'}</td></tr>`).join('')}</tbody></table>`;

const actions = (opts = {}) => `<div class="pg-actions">
      ${opts.carte === false ? '' : `<a class="pg-btn" href="../#carte">Voir la carte</a>`}
      <a class="pg-btn pg-btn-plein" href="../#commander">Commander à emporter</a>
      <a class="pg-btn" href="../#reserver">Réserver une table</a>
      <a class="pg-btn" href="tel:${I.phone}">Appeler le ${I.phoneLabel}</a>
      <a class="pg-btn" href="${esc(I.directions.google)}" rel="noopener">Itinéraire</a>
    </div>`;

const restaurantLd = {
  '@type': 'Restaurant',
  '@id': canonical + '/#restaurant',
  name: I.name,
  url: url(''),
  telephone: '+33 7 60 12 00 63',
  image: canonical + '/assets/img/nous/02-devanture.webp',
  priceRange: '20–30 €',
  servesCuisine: ['Burgers', 'Cuisine auvergnate'],
  address: { '@type': 'PostalAddress', streetAddress: I.address.street, postalCode: I.address.zip, addressLocality: I.address.city, addressRegion: 'Auvergne-Rhône-Alpes', addressCountry: 'FR' },
  geo: { '@type': 'GeoCoordinates', latitude: I.geo.lat, longitude: I.geo.lng },
  hasMap: I.google.place,
  menu: url('carte'),
  acceptsReservations: true,
  openingHoursSpecification: [3, 4, 5, 6].flatMap((d) => I.hours[d].map(([o, c]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS_EN[d], opens: o, closes: c }))),
};

function page({ slug, title, description, h1, lede, faits, corps, ld = [], image, imageAlt, actionsOpts }) {
  const p = PAGES.find((x) => x.slug === slug);
  const u = url(slug);
  const graph = [
    {
      '@type': 'WebPage', '@id': u + '#page', url: u, name: title, description, inLanguage: 'fr',
      isPartOf: { '@id': canonical + '/#site' }, about: { '@id': canonical + '/#restaurant' },
      breadcrumb: { '@id': u + '#ariane' }, dateModified: auj,
      ...(image ? { primaryImageOfPage: { '@type': 'ImageObject', url: canonical + '/' + image, width: 720, height: 720 } } : {}),
      ...(ld.length && ld[0]['@id'] ? { mainEntity: { '@id': ld[0]['@id'] } } : {}),
    },
    { '@type': 'BreadcrumbList', '@id': u + '#ariane', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Bougnat Burger', item: url('') },
      { '@type': 'ListItem', position: 2, name: p.court, item: u },
    ] },
    restaurantLd,
    ...ld,
  ];
  const autres = PAGES.filter((x) => x.slug !== slug).map((x) => `<li><a href="../${x.slug}/">${esc(x.nav)}</a></li>`).join('');
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <!-- Page écrite par tools/build-pages.mjs depuis js/bb-data.js : ne pas modifier à la main. -->
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${u}">
  <meta name="robots" content="${robots}">
  <meta name="theme-color" content="#1A130F">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="Bougnat Burger">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${u}">
  <meta property="og:image" content="${canonical}/assets/img/og-bougnat.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="geo.region" content="FR-63">
  <meta name="geo.placename" content="Clermont-Ferrand">
  <meta name="geo.position" content="${I.geo.lat};${I.geo.lng}">
  <link rel="icon" href="../assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../assets/icons/apple-touch-icon.png">
  <link rel="alternate" type="text/markdown" href="../llms.txt" title="Bougnat Burger · résumé pour assistants IA">
  <link rel="stylesheet" href="../css/fonts.css?v=${stamp}">
  <link rel="stylesheet" href="../css/pages.css?v=${stamp}">
  <script type="application/ld+json">
  ${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}
  </script>
</head>
<body>
  <a class="pg-skip" href="#contenu">Aller au contenu</a>
  <header class="pg-top">
    <a class="pg-brand" href="../"><img src="../assets/logo/badge.svg" width="40" height="40" alt=""><span>Bougnat Burger</span></a>
    <nav aria-label="Le restaurant"><a href="../carte/">Carte</a><a href="../#commander">Commander</a><a href="../#reserver">Réserver</a></nav>
  </header>
  <main id="contenu" class="pg">
    <nav class="pg-ariane" aria-label="Fil d'Ariane"><ol><li><a href="../">Bougnat Burger</a></li><li aria-current="page">${esc(p.court)}</li></ol></nav>
    <p class="pg-kicker">Burgers · Clermont-Ferrand</p>
    <h1>${h1}</h1>
    <p class="pg-lede">${lede}</p>
    ${maquette ? `<p class="pg-note">Maquette du nouveau site : commandes et réservations y sont simulées. Pour réserver ou commander aujourd'hui, appelez le <a href="tel:${I.phone}">${I.phoneLabel}</a>.</p>` : ''}
    ${image ? `<img class="pg-photo" src="../${image}" width="720" height="720" alt="${esc(imageAlt)}" fetchpriority="high">` : ''}
    <ul class="pg-faits">${faits.map((f) => `<li>${f}</li>`).join('')}</ul>
    ${actions(actionsOpts)}
${corps}
    <p class="pg-maj">Mis à jour le ${dateFr(auj)}, d'après la carte du restaurant. Prix nets, service compris.</p>
  </main>
  <footer class="pg-foot">
    <section aria-labelledby="pg-nap">
      <h2 id="pg-nap">Bougnat Burger</h2>
      <p class="pg-adr">${I.address.street}, ${I.address.zip} ${I.address.city}<br>Centre-ville, à quelques minutes à pied de la place de Jaude (tram A, arrêt Jaude)<br><a href="tel:${I.phone}">${I.phoneLabel}</a> · <a href="${esc(I.google.place)}" rel="noopener">Google Maps</a> · <a href="${esc(I.instagram)}" rel="noopener">Instagram</a> · <a href="${esc(I.facebook)}" rel="noopener">Facebook</a></p>
      ${horairesTable}
    </section>
    <nav aria-label="À lire aussi"><h2>À lire aussi</h2><ul>${autres}<li><a href="../">L'appli du restaurant : commander, réserver, fidélité</a></li></ul></nav>
    <p class="pg-legal"><a href="../mentions-legales.html">Mentions légales et confidentialité</a></p>
  </footer>
</body>
</html>
`;
}

/* ---------- 1. la carte ---------- */
const menuItem = (it) => {
  const ps = it.variants ? it.variants.map((v) => v.price) : [];
  const prix = it.variants ? (Math.min(...ps) !== Math.max(...ps) ? 'dès ' : '') + eur(Math.min(...ps)) : it.price != null ? eur(it.price) : '';
  const vars = it.variants ? `<ul>${it.variants.map((v) => `<li>${esc(v.name.fr)}${v.desc ? ` (${esc(v.desc.fr)})` : ''} : ${eur(v.price)}</li>`).join('')}</ul>` : '';
  return `<li><h3>${esc(it.name.fr)}${prix ? ` <span class="pg-prix">${prix}</span>` : ''}</h3>${it.desc ? `<p>${esc(it.desc.fr)}</p>` : ''}${it.surPlace ? '<p class="pg-fine">Sur place uniquement.</p>' : ''}${vars}</li>`;
};
const carteHtml = BB.CATS.map((cat) => {
  if (cat.id === 'burgers') {
    return `    <section id="burgers" aria-labelledby="t-burgers"><h2 id="t-burgers">${esc(cat.name.fr)}</h2>
      <p>Chaque burger est servi avec frites maison et salade. En double : +${BB.DOUBLE.steak} € avec un second steak, +${BB.DOUBLE.galette} € avec une seconde galette. Le steak peut être remplacé par une galette de pommes de terre ; sans gluten, deux galettes remplacent le pain.</p>
      <ul class="pg-plats">${BB.BURGER_LIST.map((b) => `<li id="${b.id}"><h3>${esc(ti(b))} <span class="pg-prix">${eur(b.price)}</span> <span class="pg-fine">double ${eur(b.double)}</span></h3>${b.tagline ? `<p class="pg-accroche">${esc(b.tagline.fr)}</p>` : ''}<p>${esc(BB.burgerDesc(b, 'fr', false))}</p><p class="pg-fine">${b.raw ? esc(BB.RAW[b.raw].fr) + ' ' : ''}Allergènes : ${liste(allergenes(b))}.${b.spicy ? ' Épicé.' : ''}</p></li>`).join('\n        ')}</ul>
    </section>`;
  }
  const items = BB.MENU_OTHER.filter((x) => x.cat === cat.id);
  return `    <section id="${cat.id}" aria-labelledby="t-${cat.id}"><h2 id="t-${cat.id}">${esc(cat.name.fr)}</h2>
      <ul class="pg-plats">${items.map(menuItem).join('\n        ')}</ul>
    </section>`;
}).join('\n') + (BB.MENU_OTHER.some((x) => x.alcool) ? `\n    <p class="pg-fine">L'abus d'alcool est dangereux pour la santé, à consommer avec modération. Vente d'alcool interdite aux mineurs.</p>` : '');

const offer = (p) => ({ '@type': 'Offer', price: p.toFixed(2), priceCurrency: 'EUR' });
const VEG = 'https://schema.org/VegetarianDiet', GF = 'https://schema.org/GlutenFreeDiet';
const menuLd = {
  '@type': 'Menu', '@id': url('carte') + '#menu', name: 'La carte du Bougnat Burger', inLanguage: 'fr', url: url('carte'),
  hasMenuSection: BB.CATS.map((cat) => ({
    '@type': 'MenuSection', name: cat.name.fr, url: url('carte') + '#' + cat.id,
    hasMenuItem: cat.id === 'burgers'
      ? BB.BURGER_LIST.map((b) => ({ '@type': 'MenuItem', name: ti(b), url: url('carte') + '#' + b.id, description: BB.burgerDesc(b, 'fr', false) + ' ' + BB.SIDES.fr, offers: offer(b.price), suitableForDiet: b.id === 'vegetario' ? [VEG, GF] : GF }))
      : BB.MENU_OTHER.filter((x) => x.cat === cat.id).flatMap((it) => it.variants
        ? it.variants.map((v) => ({ '@type': 'MenuItem', name: `${it.name.fr} · ${v.name.fr}`, offers: offer(v.price) }))
        : [{ '@type': 'MenuItem', name: it.name.fr, ...(it.desc ? { description: it.desc.fr } : {}), ...(it.price != null ? { offers: offer(it.price) } : {}) }]),
  })),
};

const pages = {};
pages.carte = page({
  slug: 'carte',
  title: 'Carte et prix · Bougnat Burger, burgers à Clermont-Ferrand',
  description: `La carte complète du Bougnat Burger à Clermont-Ferrand : ${BB.BURGER_LIST.length} burgers de ${eur(minP.price)} à ${eur(maxP.price)} avec frites maison, au Saint-Nectaire, Bleu d'Auvergne, Cantal ou Salers AOP ; grillades, salades, wraps, desserts maison, bières d'Auvergne. Allergènes plat par plat.`,
  h1: 'La carte du Bougnat Burger',
  lede: `${BB.BURGER_LIST.length} burgers maison de ${eur(minP.price)} (${esc(ti(minP))}) à ${eur(maxP.price)} (${esc(ti(maxP))}), frites maison et salade comprises, faits avec les fromages AOP d'Auvergne, du steak haché bouchère (viande bovine origine France) et du pain artisanal. Chaque burger existe sans gluten. Menu enfant ${eur(petiot.price)}.`,
  faits: [
    `Burgers de ${eur(minP.price)} à ${eur(maxP.price)}, frites maison et salade comprises`,
    `Double : +${BB.DOUBLE.steak} € (steak) ou +${BB.DOUBLE.galette} € (galette)`,
    `Sans gluten : tous les burgers ; végétarien : le ${esc(ti(B.vegetario))}`,
    `Fromages au lait cru : Saint-Nectaire fermier et Salers`,
  ],
  corps: `    <nav class="pg-sommaire" aria-label="Rubriques de la carte"><ul>${BB.CATS.map((c) => `<li><a href="#${c.id}">${esc(c.name.fr)}</a></li>`).join('')}</ul></nav>
${carteHtml}
    <p class="pg-fine">Allergies : les burgers et le menu enfant suivent la fiche allergènes du restaurant ; pour les autres plats, demandez à l'équipe, qui reprend chaque plat avec vous. Le restaurant ne peut pas garantir l'absence de traces.</p>`,
  ld: [menuLd],
  image: 'assets/img/nous/01-burger-double.webp',
  imageAlt: 'Un burger double du Bougnat Burger, à Clermont-Ferrand, tenu à deux mains',
  actionsOpts: { carte: false },
});

/* ---------- 2. le burger auvergnat ---------- */
const FROM = [
  { k: 'stn', keys: ['stn', 'sStn'], nom: 'Saint-Nectaire fermier AOP', txt: 'au lait cru, le fromage de la maison : en tranche fondue et dans la sauce au Saint-Nectaire.' },
  { k: 'bleu', keys: ['bleu', 'sBleu'], nom: "Bleu d'Auvergne AOP", txt: 'pasteurisé, persillé, souvent marié aux noix.' },
  { k: 'cantal', keys: ['cantal'], nom: 'Cantal jeune AOP', txt: 'pasteurisé, doux, fondant.' },
  { k: 'salers', keys: ['salers'], nom: 'Salers AOP', txt: 'au lait cru, le plus puissant de la carte.' },
  { k: 'aurillac', keys: ['aurillac'], nom: "Carré d'Aurillac", txt: 'pasteurisé, un bleu doux du Cantal.' },
  { k: 'chevre', keys: ['chevre'], nom: 'Chèvre', txt: 'pasteurisé, avec du miel dans le Cabri.' },
];
const avec = (f) => BB.BURGER_LIST.filter((b) => b.ings.some((k) => f.keys.includes(k)));
pages['burger-auvergnat-saint-nectaire'] = page({
  slug: 'burger-auvergnat-saint-nectaire',
  title: "Burger auvergnat au Saint-Nectaire, Bleu d'Auvergne et Cantal · Bougnat Burger, Clermont-Ferrand",
  description: `Le burger d'Auvergne depuis 2012 à Clermont-Ferrand : Saint-Nectaire fermier, Bleu d'Auvergne, Cantal et Salers AOP, lard, noix, steak haché bouchère, pain artisanal et frites maison. Quel burger pour quel fromage, lesquels sont au lait cru.`,
  h1: "Le burger auvergnat : Saint-Nectaire, Bleu d'Auvergne, Cantal, Salers",
  lede: `Au Bougnat Burger, à Clermont-Ferrand depuis 2012, chaque burger porte un fromage d'Auvergne : quatre AOP (Saint-Nectaire fermier, Bleu d'Auvergne, Cantal, Salers), plus du Carré d'Aurillac et du chèvre, avec du steak haché bouchère (viande bovine origine France) ou une galette de pommes de terre, du lard, des noix, et des frites maison. Le plus demandé : le ${esc(ti(B.bougnat))}, au Saint-Nectaire et au lard grillé (${eur(B.bougnat.price)}).`,
  faits: [
    'Quatre fromages AOP d\'Auvergne, plus Carré d\'Aurillac et chèvre',
    'Au lait cru : Saint-Nectaire fermier et Salers ; les autres sont pasteurisés',
    'Bières artisanales d\'Auvergne : Brasserie des Sagnes, Brasserie Desprat',
    `Ouvert depuis le ${dateFr(I.since)}, au ${I.address.street}`,
  ],
  corps: `    <section aria-labelledby="t-fromages"><h2 id="t-fromages">Quel burger pour quel fromage</h2>
      <dl class="pg-dl">${FROM.map((f) => `<dt>${esc(f.nom)}</dt><dd>${esc(f.txt)} Dans : ${liste(avec(f).map((b) => `<a href="../carte/#${b.id}">${esc(ti(b))}</a> (${eur(b.price)})`))}.</dd>`).join('')}</dl>
    </section>
    <section aria-labelledby="t-signatures"><h2 id="t-signatures">Les incontournables</h2>
      <ul class="pg-plats">${BB.BURGER_LIST.filter((b) => b.signature || b.tagline).map((b) => `<li><h3>${esc(ti(b))} <span class="pg-prix">${eur(b.price)}</span></h3>${b.tagline ? `<p class="pg-accroche">${esc(b.tagline.fr)}</p>` : ''}<p>${esc(BB.burgerDesc(b, 'fr', false))}</p></li>`).join('')}</ul>
    </section>
    <section aria-labelledby="t-bougnat"><h2 id="t-bougnat">Pourquoi « Bougnat »</h2>
      <p>Un bougnat, c'est un Auvergnat, et plus précisément ceux qui, montés à Paris, y tenaient les cafés-charbon. Le Bougnat Burger en a gardé l'esprit : un comptoir où l'on régale, avec ce que l'Auvergne fait de mieux, au cœur de Clermont-Ferrand, entre la place de Jaude et le jardin Lecoq.</p>
    </section>
    <section aria-labelledby="t-grossesse"><h2 id="t-grossesse">Grossesse et lait cru</h2>
      <p>Le Saint-Nectaire fermier et le Salers sont au lait cru. Pendant la grossesse, le ${liste(['blue', 'rillac', 'cabri', 'vegetario'].map((id) => esc(ti(B[id]))))} n'ont ni lait cru ni charcuterie crue ; l'équipe vous renseigne en cas de doute.</p>
    </section>`,
  image: 'assets/img/nous/04-cuisine.webp',
  imageAlt: "En cuisine au Bougnat Burger : les toasts au Saint-Nectaire et au Bleu d'Auvergne",
});

/* ---------- 3. sans gluten ---------- */
const gfLd = { '@type': 'ItemList', '@id': url('burger-sans-gluten-clermont-ferrand') + '#liste', name: 'Burgers sans gluten du Bougnat Burger', numberOfItems: BB.BURGER_LIST.length,
  itemListElement: BB.BURGER_LIST.map((b, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'MenuItem', name: ti(b) + ' sans gluten', description: BB.burgerDesc(b, 'fr', false, true), offers: offer(b.price), suitableForDiet: GF } })) };
pages['burger-sans-gluten-clermont-ferrand'] = page({
  slug: 'burger-sans-gluten-clermont-ferrand',
  title: 'Burger sans gluten à Clermont-Ferrand · Bougnat Burger',
  description: `Burgers sans gluten à Clermont-Ferrand : au Bougnat Burger, les ${BB.BURGER_LIST.length} burgers de la carte existent sans gluten, servis entre deux galettes de pommes de terre, au même prix (${eur(minP.price)} à ${eur(maxP.price)}), sur place ou à emporter. Traces possibles.`,
  h1: 'Des burgers sans gluten à Clermont-Ferrand',
  lede: `Oui : au Bougnat Burger, dans le centre de Clermont-Ferrand, chacun des ${BB.BURGER_LIST.length} burgers de la carte existe sans gluten. Le pain est remplacé par deux galettes de pommes de terre, au même prix (de ${eur(minP.price)} à ${eur(maxP.price)}), sur place comme à emporter. La cuisine travaille aussi le pain : des traces de gluten restent possibles.`,
  faits: [
    'Tous les burgers, sans supplément',
    'Deux galettes de pommes de terre à la place du pain',
    'Sur place, à emporter et en livraison',
    'Traces possibles : à signaler à l\'équipe en cas de maladie cœliaque',
  ],
  corps: `    <section aria-labelledby="t-gf"><h2 id="t-gf">La carte sans gluten</h2>
      <ul class="pg-plats">${BB.BURGER_LIST.map((b) => `<li><h3>${esc(ti(b))} sans gluten <span class="pg-prix">${eur(b.price)}</span></h3><p>${esc(BB.burgerDesc(b, 'fr', false, true))}</p><p class="pg-fine">Allergènes : ${liste(allergenes(b, true))}.</p></li>`).join('')}</ul>
    </section>
    <section aria-labelledby="t-gf-cmd"><h2 id="t-gf-cmd">Commander sans gluten</h2>
      <p>Sur place, dites-le en commandant. À emporter, choisissez « sans gluten » sur le burger dans l'onglet Commander, et notez votre allergie dans le mot pour la cuisine. Les frites maison accompagnent chaque burger ; pour le reste de la carte (desserts, bières), demandez à l'équipe : les bières contiennent du gluten.</p>
    </section>`,
  ld: [gfLd],
  image: 'assets/img/nous/01-burger-double.webp',
  imageAlt: 'Un burger du Bougnat Burger à Clermont-Ferrand',
});

/* ---------- 4. végétarien ---------- */
const v = B.vegetario;
pages['burger-vegetarien-clermont-ferrand'] = page({
  slug: 'burger-vegetarien-clermont-ferrand',
  title: 'Burger végétarien à Clermont-Ferrand · Bougnat Burger',
  description: `Burger végétarien à Clermont-Ferrand : le ${ti(v)} du Bougnat Burger (${eur(v.price)}), galette de pommes de terre et Cantal AOP, frites maison ; le Blue et le Rillac se font aussi sans viande. Existe sans gluten.`,
  h1: 'Des burgers végétariens à Clermont-Ferrand',
  lede: `Au Bougnat Burger, le burger végétarien, c'est le ${esc(ti(v))} : ${esc(BB.burgerDesc(v, 'fr', false).replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()))}, frites maison et salade (${eur(v.price)}, double ${eur(v.double)}). Dans les autres burgers, une galette de pommes de terre peut remplacer le steak : ${liste(sansViande.filter((b) => b.id !== 'vegetario').map((b) => 'le ' + esc(ti(b))))} n'ont alors ni viande ni charcuterie.`,
  faits: [
    `${esc(ti(v))} : ${eur(v.price)}, frites maison et salade comprises`,
    `Sans viande aussi : ${liste(sansViande.filter((b) => b.id !== 'vegetario').map((b) => esc(ti(b))))}, avec la galette`,
    'Existe sans gluten',
    'Les autres burgers gardent du lard ou du chorizo',
  ],
  corps: `    <section aria-labelledby="t-veg"><h2 id="t-veg">Les burgers sans viande</h2>
      <ul class="pg-plats">${sansViande.map((b) => `<li><h3>${esc(ti(b))} <span class="pg-prix">${eur(b.price)}</span></h3><p>${esc(BB.burgerDesc(b, 'fr', false, false, true))}</p><p class="pg-fine">${b.id === 'vegetario' ? 'Végétarien tel que servi.' : 'Végétarien en demandant la galette à la place du steak.'} Allergènes : ${liste(allergenes(b))}.</p></li>`).join('')}</ul>
    </section>`,
  image: 'assets/img/nous/06-salade.webp',
  imageAlt: "Une salade aux toasts de Bleu d'Auvergne au Bougnat Burger",
});

/* ---------- 5. à emporter et livraison ---------- */
pages['burger-a-emporter-livraison-clermont-ferrand'] = page({
  slug: 'burger-a-emporter-livraison-clermont-ferrand',
  title: 'Burger à emporter ou en livraison à Clermont-Ferrand · Bougnat Burger',
  description: `Burgers à emporter à Clermont-Ferrand, prêts en ${I.emporter.attente} minutes au 10 boulevard Léon-Malfreyt, au prix de la carte ; livraison avec ${liste(I.delivery.map((d) => d.name))}. Pas de vente à emporter le ${liste(fermeSoir)} soir.`,
  h1: 'Burgers à emporter et en livraison à Clermont-Ferrand',
  lede: `Les burgers du Bougnat Burger se prennent à emporter au ${I.address.street}, dans le centre de Clermont-Ferrand : commandés dans l'onglet Commander du site, ils sont prêts ${I.emporter.attente} minutes après, au prix de la carte. Le midi du mercredi au samedi, et le soir le mercredi et le jeudi (pas le ${liste(fermeSoir)} soir : la salle est pleine). En livraison : ${liste(I.delivery.map((d) => d.name))}.`,
  faits: [
    `Prêt en ${I.emporter.attente} minutes, sans supplément`,
    `Midi : du mercredi au samedi ; soir : mercredi et jeudi`,
    `Au-delà de ${I.emporter.maxEnCours} commandes en cours, appeler le ${I.phoneLabel}`,
    `Livraison : ${liste(I.delivery.map((d) => d.name))}`,
  ],
  corps: `    <section aria-labelledby="t-quoi"><h2 id="t-quoi">Ce qui se prend à emporter</h2>
      <p>Les burgers et les wraps, tels qu'à la carte, avec les canettes et les bières en bouteille ; grillades, salades et menu enfant se dégustent sur place. Desserts, vins, apéritifs et boissons chaudes se dégustent sur place. Chaque burger existe sans gluten, et le ${esc(ti(v))} est végétarien.</p>
    </section>
    <section aria-labelledby="t-comment"><h2 id="t-comment">Comment commander</h2>
      <ol class="pg-etapes"><li>Ouvrez l'onglet <a href="../#commander">Commander</a> et composez votre sac.</li><li>Choisissez un créneau de retrait, laissez votre prénom, votre téléphone et un mot pour la cuisine (allergies).</li><li>Passez au comptoir à l'heure dite : c'est prêt. Alcool : une pièce d'identité peut être demandée.</li></ol>
    </section>
    <section aria-labelledby="t-livraison"><h2 id="t-livraison">En livraison</h2>
      <ul class="pg-liens">${I.delivery.map((d) => `<li><a href="${esc(d.url)}" rel="noopener">${esc(d.name)}</a>${d.bike ? ' : coopérative de coursiers à vélo de Clermont-Ferrand' : ''}</li>`).join('')}</ul>
    </section>`,
  image: 'assets/img/nous/02-devanture.webp',
  imageAlt: 'La devanture du Bougnat Burger, boulevard Léon-Malfreyt à Clermont-Ferrand, le soir',
});

for (const p of PAGES) {
  if (!pages[p.slug]) throw new Error('page sans contenu : ' + p.slug);
  mkdirSync(join(root, p.slug), { recursive: true });
  writeFileSync(join(root, p.slug, 'index.html'), pages[p.slug]);
}

/* ---------- 6. le sitemap ---------- */
const LANGS = [['fr', ''], ['en', '?lang=en'], ['es', '?lang=es'], ['zh-Hans', '?lang=zh']];
const alt = LANGS.map(([l, q]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${canonical}/${q}"/>`).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${canonical}/"/>`;
const imgs = ['02-devanture', '01-burger-double', '07-bavette-frites', '04-cuisine', '05-bieres'].map((f) => `    <image:image><image:loc>${canonical}/assets/img/nous/${f}.webp</image:loc></image:image>`).join('\n');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Écrit par tools/build-pages.mjs : la page (ses quatre langues, hreflang) et les pages thématiques.
     Les mentions légales sont en noindex : pas dans le sitemap. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${LANGS.map(([, q], i) => `  <url>
    <loc>${canonical}/${q}</loc>
    <lastmod>${auj}</lastmod>
${alt}${i === 0 ? '\n' + imgs : ''}
  </url>`).join('\n')}
${PAGES.map((p) => `  <url>
    <loc>${url(p.slug)}</loc>
    <lastmod>${auj}</lastmod>
  </url>`).join('\n')}
</urlset>
`;
writeFileSync(join(root, 'sitemap.xml'), sitemap);
console.log(`${PAGES.length} pages thématiques et sitemap.xml écrits${maquette ? ' (maquette : noindex)' : ''}`);
