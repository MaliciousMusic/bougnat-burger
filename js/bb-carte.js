/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — la carte : rubriques, cartes des burgers (dessinés en éclaté par
   bb-burger.js quand il est chargé), fiche d'un plat (Ti ou double, steak ou galette),
   ajout au sac. Tout est rendu depuis bb-data.js, dans la langue courante.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;

  /* ---------- le tampon « frites maison » de la fiche : les mots courbés en haut et en bas, le cornet gravé au centre ---------- */
  // TAMPON-FRITES:START (généré par tools/tampon/tampon-frites.py : anneaux, cornet gravé en masque, chemins des mots)
  const TF_MASK = '<path d="M50.29 62.93L41.47 43.13L46.33 40.27L55.41 60.66Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M47 50.72L44.51 45.14" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M67.09 58.26L75.58 39.19L81.21 40.32L72.21 60.53Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M73.77 48.09L76.25 42.52" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M54.33 61.95L49.67 32.55L55.29 32.21L59.86 61.08Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M53.14 41.89L52.18 35.87" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M62.31 59.96L67.97 33.33L73.76 32.99L67.78 61.13Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M68.07 42.28L69.34 36.31" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M58.28 61.15L58.81 30.69L64.41 30.92L63.88 61.25Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M60.6 40.29L60.71 34.19" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M52.17 62.51L44.78 38.36L50 36.26L57.52 60.88Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M49.37 46.64L47.58 40.81" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M65.07 59.11L72.79 36.69L78.6 37.01L70.37 60.93Z" fill="#fff" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/><path d="M71.81 45.56L73.8 39.79" stroke="#000" stroke-width="1" stroke-linecap="round"/><path d="M44 56.8Q60.5 58.6 77.5 52.6L61 88Z" fill="#000" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/><path d="M44 56.8Q60.5 58.6 77.5 52.6L61 88Z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M46.5 58.8Q58 62.5 70.2 72.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M61 58.82L61 65.77 M64.4 58.3L63.39 67.08 M67.8 57.62L65.43 68.21 M71.2 56.78L67.15 69.18 M74.6 55.78L68.59 70.01" stroke="#fff" stroke-width="1.15" stroke-linecap="round"/><path d="M45.5 59.2Q60.5 61.2 75.7 54.8" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/><path d="M52 71l3.2 4.4 M56.5 79l1.8 3 M49.5 64.5l2.6 3.3" stroke="#fff" stroke-width="0.9" stroke-linecap="round"/>';
  const TF_ENCRE = '<circle cx="60" cy="60" r="55.2" fill="none" stroke-width="4.2"/><circle cx="60" cy="60" r="49.4" fill="none" stroke-width="1.3"/><circle cx="60" cy="60" r="32.6" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="0.01 3.12"/><path stroke="none" d="M18.6 55.9L19.63 58.58L22.5 58.73L20.26 60.54L21.01 63.32L18.6 61.75L16.19 63.32L16.94 60.54L14.7 58.73L17.57 58.58ZM101.4 55.9L102.43 58.58L105.3 58.73L103.06 60.54L103.81 63.32L101.4 61.75L98.99 63.32L99.74 60.54L97.5 58.73L100.37 58.58Z"/><path stroke="none" d="M37.4 50.2m-0.95 0a0.95 0.95 0 1 0 1.9 0a0.95 0.95 0 1 0 -1.9 0M35.4 45.4m-0.75 0a0.75 0.75 0 1 0 1.5 0a0.75 0.75 0 1 0 -1.5 0M39.6 44.2m-0.65 0a0.65 0.65 0 1 0 1.3 0a0.65 0.65 0 1 0 -1.3 0M34.8 54.2m-0.6 0a0.6 0.6 0 1 0 1.2 0a0.6 0.6 0 1 0 -1.2 0M82.6 49.6m-0.8 0a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0M84.8 54.6m-0.6 0a0.6 0.6 0 1 0 1.2 0a0.6 0.6 0 1 0 -1.2 0"/><g fill="none" stroke-width="1.15" stroke-linecap="round" opacity=".75" transform="translate(1.6 -1.3)"><path d="M6.59 38.42A57.6 57.6 0 0 1 38.42 6.59" stroke-dasharray="11 2.6 5 3.4 22 4"/><path d="M116.08 73.98A57.8 57.8 0 0 1 95.59 105.55" stroke-dasharray="7 3 16 2.4"/></g><path stroke="none" d="M56.66 118.48a0.61 0.61 0 1 0 1.22 0a0.61 0.61 0 1 0 -1.22 0M84.36 6.82a0.6 0.6 0 1 0 1.21 0a0.6 0.6 0 1 0 -1.21 0M7.38 32.66a0.48 0.48 0 1 0 0.97 0a0.48 0.48 0 1 0 -0.97 0M14.8 103.17a0.7 0.7 0 1 0 1.39 0a0.7 0.7 0 1 0 -1.39 0M97.17 109.48a0.38 0.38 0 1 0 0.76 0a0.38 0.38 0 1 0 -0.76 0M13.35 22.52a0.44 0.44 0 1 0 0.87 0a0.44 0.44 0 1 0 -0.87 0M99.33 16.01a0.84 0.84 0 1 0 1.68 0a0.84 0.84 0 1 0 -1.68 0M114.23 34.44a0.73 0.73 0 1 0 1.47 0a0.73 0.73 0 1 0 -1.47 0M103.07 102.06a0.39 0.39 0 1 0 0.78 0a0.39 0.39 0 1 0 -0.78 0M80.89 4.92a0.76 0.76 0 1 0 1.52 0a0.76 0.76 0 1 0 -1.52 0M85.49 113.53a0.7 0.7 0 1 0 1.4 0a0.7 0.7 0 1 0 -1.4 0"/>';
  const TF_HAUT = 'M23.1 60A36.9 36.9 0 0 1 96.9 60';
  const TF_BAS = 'M14.7 60A45.3 45.3 0 0 0 105.3 60';
  // TAMPON-FRITES:END
  function tamponFrites() {
    const haut = BB.t('tamponHaut'), bas = BB.t('tamponBas');
    const cjk = /[\u3000-\u9fff]/.test(haut + bas);
    // la place sur l'arc (≈ 72 en haut, 80 en bas) : les mots longs se serrent, les idéogrammes s'espacent
    const esp = (txt) => (cjk ? 9 : txt.length > 6 ? 1.2 : 2.4);
    const taille = (txt, place) => Math.min(cjk ? 15 : 12.6, (place - (txt.length - 1) * esp(txt)) / (txt.length * (cjk ? 1 : 0.72)));
    const mot = (id, txt, fs, ls) => `<text stroke="none" font-size="${fs}" letter-spacing="${ls}"${cjk ? ' font-weight="700"' : ''} text-anchor="middle"><textPath href="#${id}" startOffset="50%">${txt}</textPath></text>`;
    return `<svg class="empreinte" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs><path id="tf-haut" d="${TF_HAUT}"/><path id="tf-bas" d="${TF_BAS}"/>
      <mask id="tf-masque" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">${TF_MASK}</mask></defs>
      <g transform="rotate(-10 60 60)" filter="url(#encre-tampon)" fill="currentColor" stroke="currentColor" font-family="'Alfa Slab One', Rockwell, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', Georgia, sans-serif">
        ${TF_ENCRE}<rect width="120" height="120" stroke="none" mask="url(#tf-masque)"/>
        ${mot('tf-haut', haut, taille(haut, 72), esp(haut))}
        ${mot('tf-bas', bas, taille(bas, 80), esp(bas))}
      </g></svg>`;
  }
  // le tampon lui-même, vu de dessus (monture en bois, bague de laiton, poignée) : il descend, appuie, se relève
  function placerGeste() {
    const tp = $('#p-tampon'), g = $('#tampon-geste');
    if (!tp || !g) return;
    g.hidden = tp.hidden;
    if (tp.hidden) return;
    const panel = tp.closest('.sheet-panel'), a = tp.getBoundingClientRect(), p = panel.getBoundingClientRect();
    Object.assign(g.style, { left: a.left - p.left + 'px', top: a.top - p.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  }
  const TAMPONNEUR = `<span class="ombre-tampon" aria-hidden="true"></span><svg class="tamponneur" viewBox="0 0 120 160" aria-hidden="true" focusable="false">
      <defs><linearGradient id="tf-bois" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A3519"/><stop offset=".32" stop-color="#C48A54"/><stop offset=".62" stop-color="#9A623A"/><stop offset="1" stop-color="#4E2C14"/></linearGradient>
      <radialGradient id="tf-pommeau" cx=".38" cy=".32" r=".78"><stop offset="0" stop-color="#E0A873"/><stop offset=".55" stop-color="#9A623A"/><stop offset="1" stop-color="#4E2C14"/></radialGradient>
      <linearGradient id="tf-laiton" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A5A22"/><stop offset=".42" stop-color="#F2D68C"/><stop offset="1" stop-color="#6E5020"/></linearGradient></defs>
      <path d="M8 112v22a52 13 0 0 0 104 0v-22z" fill="url(#tf-bois)"/>
      <path d="M9 132v6a51 12.5 0 0 0 102 0v-6a51 12.5 0 0 1-102 0z" fill="#2A1F18"/>
      <ellipse cx="60" cy="112" rx="52" ry="13" fill="#B67C4A"/>
      <ellipse cx="60" cy="112" rx="51" ry="12.2" fill="none" stroke="#E7B888" stroke-opacity=".5" stroke-width="1.2"/>
      <path d="M50.5 42c1.4 18-.4 38-3.5 58h26c-3.1-20-4.9-40-3.5-58z" fill="url(#tf-bois)"/>
      <path d="M44.5 99h31v9h-31z" fill="url(#tf-laiton)"/>
      <ellipse cx="60" cy="108" rx="15.5" ry="3.6" fill="#8A6A2C"/>
      <ellipse cx="60" cy="30" rx="21" ry="20" fill="url(#tf-pommeau)"/>
      <ellipse cx="52.5" cy="21.5" rx="7.5" ry="4.5" fill="#FFF3DC" opacity=".38" transform="rotate(-28 52.5 21.5)"/>
    </svg>`;

  /* ---------- le moteur 3D (fiche seulement) : chargé à la demande, sans bloquer le démarrage ---------- */
  const VERSION = ((document.currentScript && /\?v=[^&"]+/.exec(document.currentScript.src)) || [''])[0];
  let moteur = null;
  const moteurPret = () => !!(BB.Burger && BB.Plat);
  function chargerMoteur() {
    if (moteurPret()) return Promise.resolve();
    if (moteur) return moteur;
    const script = (f) => new Promise((ok) => { const s = document.createElement('script'); s.src = 'js/' + f + '.js' + VERSION; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
    moteur = script('bb-bake').then(() => script('bb-burger')).then(() => script('bb-plat'));
    // sans vignettes toutes prêtes (?cuire, outils), la carte se redessine avec le moteur
    if (!BB.VIGNETTES) moteur.then(() => BB.emit('burgers-ready'));
    return moteur;
  }
  BB.chargerMoteur = chargerMoteur;
  const byId = new Map();
  const all = () => [...BB.BURGER_LIST, ...BB.MENU_OTHER];
  all().forEach((it) => byId.set(it.id, it));
  BB.menuItem = (id) => byId.get(id);
  // les plats ajoutés au comptoir arrivent avec les réglages de la carte (BB.restoApi.carte.appliquer) : on les indexe aussi
  BB.menuItemsChanged = () => all().forEach((it) => byId.set(it.id, it));

  /* ---------- le dessin d'un burger (si bb-burger.js est là) ---------- */
  // Retrouve la recette dessinée : clés possibles 'ti-bougnat' (Ti), 'bougnat' (double), 'petiot'…
  function drawnRecipe(item, { double = false, veggie = false, sansGluten = false } = {}) {
    const rec = recetteDe(item, { double, veggie });
    return rec && sansGluten && BB.sansGluten ? BB.sansGluten(rec) : rec; // des galettes à la place du pain
  }
  function recetteDe(item, { double, veggie }) {
    const R = BB.BURGERS;
    if (!R) return null;
    const keys = item.id === 'petiot' ? ['petiot'] : double ? [item.id, item.id + '-double', 'double-' + item.id] : ['ti-' + item.id, item.id + '-ti', item.id];
    let rec = null;
    for (const k of keys) if (R[k]) { rec = R[k]; break; }
    if (!rec) return null;
    if (!veggie || !Array.isArray(rec.layers)) return rec;
    if (BB.withPatty) return BB.withPatty(rec, 'galette'); // étiquettes et couches suivent
    // version végé : la galette remplace le steak (même place dans l'empilement)
    const swap = (id) => (/^steak/.test(id) ? id.replace(/^steak[^,]*/, 'galette') : id);
    return Object.assign({}, rec, { layers: rec.layers.map((l) => (typeof l === 'string' ? swap(l) : Object.assign({}, l, { id: swap(l.id || '') }))) });
  }
  BB.drawnRecipe = drawnRecipe;

  const live = new Set(); // burgers dessinés actuellement montés
  /* Les sons de l'assemblage : dans la fiche seulement (sur la carte, vingt vignettes à la fois feraient un vacarme),
     et pendant le premier cycle après l'ouverture (ensuite le plat boucle en silence). Événements de bb-burger.js / bb-plat.js. */
  // les couches d'un burger (kind de bb-burger.js ; les autres, d'après leur id)
  const COUCHE = { 'pain-bas': 'pain', 'pain-haut': 'pain', steak: 'steak', galette: 'steak', fromage: 'fromage', salade: 'feuille', tomate: 'tranche', oignon: 'tranche', jambon: 'tranche', lard: 'tranche' };
  const COUCHE_ID = { noix: 'noix', walnuts: 'noix', paillasson: 'feuille', rosti: 'feuille', chorizo: 'tranche', poivrons: 'tranche', peppers: 'tranche', miel: 'sauce', honey: 'sauce' };
  // ce qui se pose dans une assiette (kind de bb-plat.js)
  const POSE = {
    assiette: 'bol', ardoise: 'bol', ramequin: 'bol', coupe: 'bol',
    salade: 'feuille', herbes: 'feuille', frites: 'feuille',
    tomates: 'tranche', poivrons: 'tranche', jambon: 'tranche', saumon: 'tranche', poulet: 'tranche',
    fromage: 'fromage', meringue: 'fromage', boule: 'fromage', 'fruit-givre': 'fromage', fruits: 'fromage', cafe: 'fromage',
    noix: 'noix', pignons: 'noix', croutons: 'noix', amandes: 'noix',
    toast: 'pain', galette: 'pain', gateau: 'pain', tarte: 'pain',
    miel: 'sauce', sauce: 'sauce', coulant: 'sauce', chocolat: 'sauce',
    viande: 'steak', verre: 'verre', bouteille: 'verre',
  };
  const AUTRES = { fond: 'fonte', sauce: 'sauce', eclate: 'eclate', recompose: 'rassemble', envol: 'envole', etiquette: 'etiquette', roule: 'roule', coupe: 'coupe', verse: 'verse', mousse: 'fizz', bulles: 'fizz' };
  let sonsJusqua = 0;
  // la fiche : pendant que le plat en 3D prépare ses textures, sa vignette toute prête (fondue dès que la composition part)
  function attente(vis, it, toujours) {
    const url = BB.VIGNETTES && BB.VIGNETTES[it.id];
    if (!url || (!toujours && (BB.reduced || (sheet.double && it.cat === 'burgers')))) return;
    if (vis.querySelector('img.attente:not(.fin)')) return; // (déjà là : celle posée à l'ouverture de la fiche)
    const img = new Image();
    img.className = 'attente';
    img.alt = '';
    img.dataset.id = it.id;
    img.src = url;
    vis.appendChild(img);
    setTimeout(() => finAttente(vis), 8000); // au pire
  }
  function finAttente(vis) {
    const img = (vis || document).querySelector('#p-visual .attente, .attente');
    if (!img) return;
    img.classList.add('fin');
    setTimeout(() => img.remove(), 400);
  }
  // les temps forts du plat de la fiche : le son ; la vignette d'attente s'efface ; après un tour, le plat s'arrête
  // (plus rien ne tourne, il reste manipulable au doigt)
  function evFiche(type, info) {
    sonAssemblage(type, info);
    if (type === 'compose') finAttente();
    if (type === 'envol' && sheet.burger && sheet.burger.stop) sheet.burger.stop();
  }
  function sonAssemblage(type, info) {
    info = info || {};
    if (!BB.sfx || info.hero === false || performance.now() > sonsJusqua) return;
    const nom = type === 'couche' ? COUCHE[info.kind] || COUCHE_ID[info.id] || 'pain' : type === 'pose' ? POSE[info.kind] || 'pain' : AUTRES[type];
    if (nom) BB.sfx.play(nom, { force: info.force != null ? 0.55 + 0.45 * info.force : 1, i: info.i || 0 });
  }
  function mountBurger(host, item, opts, variant) {
    if (!BB.Burger) return null;
    const rec = drawnRecipe(item, variant);
    if (!rec) return null;
    try {
      host.querySelector('.ph') && host.querySelector('.ph').remove();
      const b = new BB.Burger(host, rec, Object.assign({ lang: BB.lang }, opts));
      live.add(b);
      return b;
    } catch (e) {
      console.warn('Burger non dessiné', item.id, e);
      return null;
    }
  }
  // Monte les cartes quand elles approchent de l'écran (pas 20 dessins d'un coup)
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const host = en.target;
      io.unobserve(host);
      const item = byId.get(host.dataset.id);
      if (item && !host._burger) host._burger = monter(host, item, { size: 'card', labels: false, interactive: false, autoplay: 'once' });
    });
  }, { rootMargin: '200px 0px' }) : null;
  const dessine = (it) => it.cat === 'burgers' || !!it.burger || !!(BB.VIGNETTES && BB.VIGNETTES[it.id]) || !!(BB.Plat && BB.hasPlat && BB.hasPlat(it.id)) || !!(BB.PHOTOS && BB.PHOTOS[it.id]);
  function mountPlat(host, item, opts) {
    if (!BB.Plat || !BB.hasPlat || !BB.hasPlat(item.id)) return null;
    try {
      host.querySelector('.ph') && host.querySelector('.ph').remove();
      const p = new BB.Plat(host, item.id, Object.assign({ lang: BB.lang }, opts));
      live.add(p);
      return p;
    } catch (e) {
      console.warn('Plat non dessiné', item.id, e);
      return null;
    }
  }
  // la variante dessinée par défaut d'une famille de boissons (sa teinte)
  const teinteDe = (it, v) => (v ? v.teinte || v.id : it.variants ? it.variants[0].teinte || it.variants[0].id : undefined);
  // la vignette toute prête (assets/img/vignettes/, js/bb-vignettes.js) : une simple image, rien à cuire ni à animer
  // Elle alterne avec la photo du plat (BB.PHOTOS) : un fondu enchaîné en CSS, sur le compositeur ; sans photo,
  // un cadre « photo à venir » tient sa place (les photos du restaurant arriveront).
  function vignette(host, item) {
    const url = BB.VIGNETTES && BB.VIGNETTES[item.id];
    if (!url) return photoSeule(host, item);
    const ph = host.querySelector('.ph');
    if (ph) ph.remove();
    const img = new Image();
    img.className = 'bb-still vignette';
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.onload = () => img.classList.add('charge');
    img.src = url;
    host.appendChild(img);
    const photo = el('span', 'photo-plat');
    photo.setAttribute('aria-hidden', 'true');
    const purl = BB.PHOTOS && BB.PHOTOS[item.id];
    if (purl) {
      const p = new Image();
      p.alt = '';
      p.decoding = 'async';
      p.loading = 'lazy';
      p.draggable = false;
      p.onload = () => photo.classList.add('pret'); // (le cadre n'apparaît qu'avec sa photo décodée : pas de disque vide)
      p.src = purl;
      photo.appendChild(p);
    } else {
      photo.classList.add('a-venir');
      photo.innerHTML = `<svg aria-hidden="true"><use href="#i-photo"/></svg><small>${esc(BB.t('photoAVenir'))}</small>`;
    }
    host.appendChild(photo);
    host.classList.add('alterne');
    return { vignette: true, destroy() { img.remove(); photo.remove(); host.classList.remove('alterne'); } };
  }
  // un plat sans dessin mais avec sa photo (posée au comptoir) : la photo seule, ronde, à la place de la vignette
  function photoSeule(host, item) {
    const purl = BB.PHOTOS && BB.PHOTOS[item.id];
    if (!purl) return null;
    const ph = host.querySelector('.ph');
    if (ph) ph.remove();
    const photo = el('span', 'photo-plat seule');
    photo.setAttribute('aria-hidden', 'true');
    const p = new Image();
    p.alt = ''; p.decoding = 'async'; p.draggable = false;
    p.onload = () => photo.classList.add('pret');
    p.src = purl;
    photo.appendChild(p);
    host.appendChild(photo);
    return { vignette: true, destroy() { photo.remove(); } };
  }
  function monter(host, item, opts) {
    if (opts && opts.size === 'card') { const v = vignette(host, item); if (v) return v; }
    if (item.cat === 'burgers' || item.burger) return mountBurger(host, item, opts, {});
    return mountPlat(host, item, Object.assign({ variant: teinteDe(item) }, opts));
  }
  // les vignettes à l'écran (et un peu autour) : seules celles-là flottent
  const vuIO = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => en.target.classList.toggle('is-vu', en.isIntersecting));
  }, { rootMargin: '120px 0px' }) : null;
  const suivreVu = (root) => root.querySelectorAll('.bcard, .sig-card').forEach((c) => (vuIO ? vuIO.observe(c) : c.classList.add('is-vu')));
  function lazyBurger(host) {
    if (io) io.observe(host);
    else host._burger = monter(host, byId.get(host.dataset.id), { size: 'card', labels: false, interactive: false, autoplay: 'once' });
  }

  /* ---------- rendu de la carte ---------- */
  // ligne : la mention « sur place » passe sous la description (à côté du prix, elle écrase le nom)
  function priceHTML(item, ligne) {
    if (item.cat === 'burgers') {
      return `<span class="price"><span class="p-main">${esc(BB.fmtPriceL(item.price))}</span><span class="p-alt">${esc(BB.t('double'))} ${esc(BB.fmtPriceL(item.double))}</span></span>`;
    }
    const surPlace = item.surPlace && !ligne ? `<span class="p-alt">${esc(BB.t('surPlace'))}</span>` : '';
    if (item.variants) {
      const ps = item.variants.map((v) => v.price).filter((n) => n != null);
      const lo = Math.min(...ps), hi = Math.max(...ps);
      return `<span class="price"><span class="p-main">${lo !== hi ? esc(BB.t('from')) + ' ' : ''}${esc(BB.fmtPriceL(lo))}</span>${surPlace}</span>`;
    }
    if (item.price == null) return `<span class="price"><span class="p-alt">${esc(item.surPlace ? BB.t('surPlace') : BB.t('priceOnSite'))}</span></span>`;
    return `<span class="price"><span class="p-main">${esc(BB.fmtPriceL(item.price))}</span>${surPlace}</span>`;
  }

  function tagsHTML(item) {
    const t = [];
    const tag = (cls, txt, ic) => `<span class="${cls}" role="img" title="${esc(txt)}" aria-label="${esc(txt)}">${icon(ic + '-net')}</span>`; // sans encre : elles sont des dizaines
    if (item.veggie) t.push(tag('tag', BB.t('veggie'), 'i-feuille'));
    if (item.raw) t.push(tag('tag allerg', BB.t('raw'), 'i-lait-cru')); // (le lait cru : un allergène, en rose)
    if (item.spicy) t.push(tag('tag hot', BB.t('spicy'), 'i-piment'));
    if (item.homemade) t.push(tag('tag', BB.t('homemade'), 'i-dessert'));
    if (item.local) t.push(tag('tag', BB.t('local'), 'i-pin'));
    return t.length ? `<span class="tags">${t.join('')}</span>` : '';
  }

  // « Épuisé aujourd'hui », coché au comptoir (BB.restoApi.carte) : le plat reste à sa place, grisé
  const epuiseHTML = (item) => (item._epuise ? `<span class="epuise-badge">${esc(BB.t('epuiseCourt'))}</span>` : '');
  function burgerCard(item) {
    const b = el('button', 'bcard reveal' + (item._epuise ? ' epuise' : ''));
    b.type = 'button';
    b.dataset.open = item.id;
    b.dataset.item = item.id;
    b.setAttribute('data-sfx', 'open');
    b.innerHTML = `${tagsHTML(item)}<div class="vis" data-id="${item.id}"><div class="ph">${icon('i-burger')}</div></div>${epuiseHTML(item)}
      <h4>${esc(BB.t('ti'))} ${esc(BB.tr(item.name))}</h4>${priceHTML(item)}`;
    return b;
  }

  const commandable = (item) => BB.aEmporter(item);
  const ouvrable = (item) => commandable(item) || dessine(item) || !!item.variants || item.price != null;
  function platCard(item) {
    const b = el('button', 'bcard reveal' + (commandable(item) ? '' : ' sur-place') + (item._epuise ? ' epuise' : ''));
    b.type = 'button';
    b.dataset.open = item.id;
    b.dataset.item = item.id;
    b.setAttribute('data-sfx', 'open');
    const cat = BB.CATS.find((c) => c.id === item.cat);
    b.innerHTML = `${tagsHTML(item)}<div class="vis" data-id="${item.id}"><div class="ph">${icon(cat ? cat.icon : 'i-burger')}</div></div>${epuiseHTML(item)}
      <h4>${esc(BB.tr(item.name))}</h4>${priceHTML(item)}`;
    return b;
  }
  function itemRow(item) {
    const addable = ouvrable(item);
    const li = el('li', 'reveal' + (commandable(item) ? '' : ' sur-place'));
    li.dataset.item = item.id;
    const b = el(addable ? 'button' : 'div', 'item' + (addable ? '' : ' plain') + (item._epuise ? ' epuise' : ''));
    if (addable) { b.type = 'button'; b.dataset.open = item.id; b.setAttribute('data-sfx', 'open'); }
    const mini = [];
    if (item.sides) mini.push(`<span>${icon('i-frites')}${esc(BB.tr(BB.SIDES).replace(/\.$/, ''))}</span>`);
    if (item.raw) mini.push(`<span>${icon('i-lait-cru')}${esc(BB.t('raw'))}</span>`);
    if (item.homemade) mini.push(`<span>${icon('i-dessert')}${esc(BB.t('homemade'))}</span>`);
    if (item.local) mini.push(`<span>${icon('i-pin')}${esc(BB.t('local'))}</span>`);
    if (item.surPlace && (item.price != null || item.variants)) mini.push(`<span>${icon('i-couverts')}${esc(BB.t('surPlace'))}</span>`);
    b.innerHTML = `<h4>${esc(BB.tr(item.name))}${epuiseHTML(item)}</h4>${priceHTML(item, true)}
      ${item.desc ? `<p>${esc(BB.tr(item.desc))}</p>` : ''}${mini.length ? `<span class="mini">${mini.join('')}</span>` : ''}`;
    li.appendChild(b);
    return li;
  }

  function renderMenu() {
    const menu = $('#menu');
    if (!menu) return;
    live.forEach((b) => { try { b.destroy && b.destroy(); } catch (e) { /* déjà parti */ } });
    live.clear();
    menu.innerHTML = '';
    BB.CATS.forEach((cat) => {
      const sec = el('section', 'menu-sec');
      sec.id = 'm-' + cat.id;
      sec.innerHTML = `<h3 class="reveal">${icon(cat.icon)}${esc(BB.tr(cat.name))}</h3>`;
      if (cat.id === 'burgers') {
        sec.appendChild(el('p', 'sec-note', esc(BB.t('burgersNote'))));
        const grid = el('div', 'grid-burgers');
        BB.BURGER_LIST.forEach((it) => grid.appendChild(burgerCard(it)));
        sec.appendChild(grid);
      } else {
        const items = BB.MENU_OTHER.filter((it) => it.cat === cat.id);
        const vignettes = items.filter(dessine), lignes = items.filter((it) => !dessine(it));
        if (vignettes.length) {
          const grid = el('div', 'grid-burgers grid-plats');
          vignettes.forEach((it) => grid.appendChild(platCard(it)));
          sec.appendChild(grid);
        }
        if (lignes.length) {
          const ul = el('ul', 'list-items');
          lignes.forEach((it) => ul.appendChild(itemRow(it)));
          sec.appendChild(ul);
        }
        if (cat.id === 'boissons') sec.appendChild(el('p', 'fine alcool-note', esc(BB.t('alcool'))));
      }
      menu.appendChild(sec);
    });
    menu.querySelectorAll('.bcard .vis').forEach(lazyBurger);
    suivreVu(menu);
    renderCommande();
  }

  /* ---------- l'espace de commande (onglet Commander) : seulement ce qui se commande en ligne ----------
     Les burgers, les wraps, les canettes et les bières en bouteille (BB.aEmporter) ; un toucher ouvre la même fiche
     que la carte, « Ajouter au sac » y remplit le sac, affiché à côté (ordinateur) ou dessous (téléphone). */
  function renderCommande() {
    const box = $('#cmd-plats');
    if (!box) return;
    box.innerHTML = '';
    BB.CATS.forEach((cat) => {
      const items = (cat.id === 'burgers' ? BB.BURGER_LIST : BB.MENU_OTHER.filter((it) => it.cat === cat.id)).filter((it) => commandable(it));
      if (!items.length) return;
      const sec = el('section', 'cmd-sec');
      sec.innerHTML = `<h3>${icon(cat.icon)}${esc(BB.tr(cat.name))}</h3>`;
      const cartes = items.filter((it) => cat.id === 'burgers' || dessine(it)), lignes = items.filter((it) => cat.id !== 'burgers' && !dessine(it));
      if (cartes.length) {
        const grid = el('div', 'grid-burgers grid-cmd');
        cartes.forEach((it) => grid.appendChild(cat.id === 'burgers' ? burgerCard(it) : platCard(it)));
        sec.appendChild(grid);
      }
      if (lignes.length) {
        const ul = el('ul', 'list-items');
        lignes.forEach((it) => ul.appendChild(itemRow(it)));
        sec.appendChild(ul);
      }
      box.appendChild(sec);
    });
    box.querySelectorAll('.reveal').forEach((n) => n.classList.remove('reveal')); // (pas d'apparition au défilement ici : tout est là d'emblée)
    box.querySelectorAll('.bcard .vis').forEach(lazyBurger);
    suivreVu(box);
  }

  function renderChips() {
    const nav = $('#chips');
    if (!nav) return;
    nav.innerHTML = '';
    BB.CATS.forEach((cat, i) => {
      const c = el('button', 'chip' + (i === 0 ? ' is-on' : ''), `${icon(cat.icon)}<span>${esc(BB.tr(cat.name))}</span>`);
      c.type = 'button';
      c.dataset.cat = cat.id;
      c.setAttribute('data-sfx', 'tab');
      c.dataset.sfxI = String(i);
      c.addEventListener('click', () => {
        const sec = document.getElementById('m-' + cat.id);
        const sc = $('#carte-scroll');
        if (sec && sc) {
          lockSpy = true;
          sc.scrollTo({ top: sec.offsetTop - 56 - barreH(), behavior: BB.reduced ? 'auto' : 'smooth' });
          setTimeout(() => { lockSpy = false; }, 700);
        }
        setChip(cat.id);
      });
      nav.appendChild(c);
    });
  }
  let lockSpy = false;
  // la barre du haut flotte au-dessus des vues : les sauts et l'éclaireur des rubriques en tiennent compte
  const barreH = () => (document.querySelector('.topbar') || {}).offsetHeight || 0;
  function setChip(id) {
    document.querySelectorAll('#chips .chip').forEach((c) => {
      const on = c.dataset.cat === id;
      c.classList.toggle('is-on', on);
      // on fait défiler la seule rangée de puces (scrollIntoView ferait aussi défiler la carte et annulerait le saut vers la rubrique)
      if (on && c.parentElement) {
        const nav = c.parentElement;
        nav.scrollTo({ left: Math.max(0, c.offsetLeft - (nav.clientWidth - c.clientWidth) / 2), behavior: BB.reduced ? 'auto' : 'smooth' });
      }
    });
  }
  let spyCur = null;
  function spy() {
    const sc = $('#carte-scroll');
    if (!sc) return;
    let raf = 0;
    sc.addEventListener('scroll', () => {
      if (raf || lockSpy) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = sc.scrollTop + 90 + barreH();
        let cur = BB.CATS[0].id;
        BB.CATS.forEach((c) => { const s = document.getElementById('m-' + c.id); if (s && s.offsetTop <= y) cur = c.id; });
        if (cur !== spyCur) { spyCur = cur; setChip(cur); } // les puces ne bougent que quand la rubrique change
      });
    }, { passive: true });
  }

  /* ---------- les filtres : grossesse et les 14 allergènes ----------
     Ce qui contient un des allergènes cochés (ou ce qu'on déconseille enceinte) passe à 20 %, son symbole en gros
     au centre ; ce dont on ne connaît pas la composition, un « ? ». D'après la composition (bb-data.js), à confirmer. */
  const filtres = new Set((BB.store.get('filtres', []) || []).filter((k) => k === 'enceinte' || BB.ALLERGEN_LABELS[k]));
  const nomFiltre = (k) => (k === 'enceinte' ? BB.t('fEnceinte') : BB.tr(BB.ALLERGEN_LABELS[k]));
  const icFiltre = (k) => 'al-' + k;
  function ecart(item) {
    const al = BB.allergens(item, !!item.sansGluten && filtres.has('gluten'));
    const touche = [...filtres].filter((k) => (k === 'enceinte' ? BB.grossesse(item).length > 0 : al.includes(k)));
    const inconnu = !touche.length && !!item.compoInconnue && [...filtres].some((k) => k !== 'enceinte');
    return { touche, inconnu };
  }
  function renderFiltres() {
    const rang = $('#filtres-rang');
    if (!rang) return;
    rang.innerHTML = ['enceinte', ...BB.ALLERGENES].map((k) => `<button type="button" class="filtre${k === 'enceinte' ? ' f-enceinte' : ''}" data-filtre="${k}" aria-pressed="${filtres.has(k)}" data-sfx="none">${icon(icFiltre(k))}<span>${esc(nomFiltre(k))}</span></button>`).join('');
    let note = $('#filtres-note');
    if (!note) {
      note = el('div', 'filtres-note');
      note.id = 'filtres-note';
      note.setAttribute('aria-live', 'polite');
      $('#filtres-panneau').after(note);
    }
  }
  function appliquerFiltres() {
    const menu = $('#menu');
    if (!menu) return;
    let n = 0;
    menu.querySelectorAll('[data-item]').forEach((c) => {
      const it = byId.get(c.dataset.item);
      if (!it) return;
      const e = filtres.size ? ecart(it) : { touche: [], inconnu: false };
      const hors = e.touche.length > 0 || e.inconnu;
      c.classList.toggle('ecarte', hors);
      let marque = c.querySelector(':scope > .ecarte-ic, :scope > .item > .ecarte-ic');
      const hote = c.matches('li') ? c.querySelector('.item') : c;
      if (!hors) { if (marque) marque.remove(); return; }
      n++;
      if (!marque) { marque = el('span', 'ecarte-ic'); hote.appendChild(marque); }
      const txt = e.inconnu ? BB.t('fInconnu') : BB.t('fContient', { a: BB.liste(e.touche.map(nomFiltre)) });
      marque.innerHTML = (e.inconnu ? '<b aria-hidden="true">?</b>' : e.touche.slice(0, 2).map((k) => `<svg aria-hidden="true" class="${k === 'enceinte' ? 'enc' : ''}"><use href="#${icFiltre(k)}-net"/></svg>`).join('')) + `<span class="sr-only">${esc(txt)}</span>`;
      marque.classList.toggle('deux', !e.inconnu && e.touche.length > 1);
      marque.classList.toggle('enc', !e.inconnu && e.touche[0] === 'enceinte');
      marque.title = txt;
    });
    // la note sous les filtres, et le rappel dans la rangée collante des rubriques
    const note = $('#filtres-note');
    if (note) {
      note.hidden = !filtres.size;
      if (filtres.size) note.innerHTML = `<span>${esc(BB.t(n === 1 ? 'fNote1' : 'fNote', { n }))}</span><button type="button" class="filtres-raz" data-sfx="close">${esc(BB.t('fRaz'))}</button>`;
    }
    const nav = $('#chips');
    if (nav) {
      let r = nav.querySelector('.chip-filtre');
      if (!filtres.size) { if (r) r.remove(); return; }
      if (!r) { r = el('button', 'chip chip-filtre'); r.type = 'button'; r.setAttribute('data-sfx', 'tab'); nav.prepend(r); }
      r.innerHTML = [...filtres].slice(0, 3).map((k) => icon(icFiltre(k) + '-net')).join('') + `<span>${esc(BB.t(filtres.size > 1 ? 'fActifsN' : 'fActifs1', { n: filtres.size }))}</span>`;
      r.setAttribute('aria-label', BB.t('fActifsLong', { a: BB.liste([...filtres].map(nomFiltre)) }));
    }
  }
  // le bouton « Allergènes et grossesse » déplie la grille ; il porte le nombre de filtres cochés
  function ouvrirFiltres(on) {
    const box = $('#filtres'), btn = $('#filtres-titre');
    if (!box || !btn) return;
    box.classList.toggle('is-open', on);
    btn.setAttribute('aria-expanded', String(on));
  }
  function compterFiltres() {
    const n = $('#filtres-n');
    if (!n) return;
    n.hidden = !filtres.size;
    n.textContent = String(filtres.size);
  }
  function initFiltres() {
    const box = $('#filtres');
    if (!box) return;
    compterFiltres();
    if (filtres.size) ouvrirFiltres(true);
    $('#filtres-titre').addEventListener('click', () => ouvrirFiltres(!box.classList.contains('is-open')));
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filtre]');
      if (b) {
        const k = b.dataset.filtre, on = !filtres.has(k);
        if (on) filtres.add(k); else filtres.delete(k);
        b.setAttribute('aria-pressed', String(on));
        BB.sfx && BB.sfx.play(on ? 'stamp' : 'down', on ? { gain: 0.5 } : {});
      } else if (e.target.closest('.filtres-raz')) {
        filtres.clear();
        box.querySelectorAll('[data-filtre]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      } else return;
      BB.store.set('filtres', [...filtres]);
      compterFiltres();
      appliquerFiltres();
    });
    // le rappel des filtres (rangée des rubriques) ramène aux filtres
    $('#chips').addEventListener('click', (e) => {
      if (!e.target.closest('.chip-filtre')) return;
      e.stopPropagation();
      ouvrirFiltres(true);
      const sc = $('#carte-scroll');
      if (sc) sc.scrollTo({ top: Math.max(0, box.offsetTop - 70 - barreH()), behavior: BB.reduced ? 'auto' : 'smooth' });
    }, true);
  }

  /* ---------- les incontournables de l'accueil : un bandeau qui défile en boucle ----------
     Les cartes sont posées deux fois (la seconde série, muette pour les lecteurs d'écran et hors tabulation) ;
     le rang avance tout seul et, arrivé au bout de la première série, revient d'une série en arrière sans que
     ça se voie. On peut toujours le faire glisser au doigt : il s'arrête, puis repart. */
  function renderSignatures() {
    const row = $('#sig-row');
    if (!row) return;
    row.innerHTML = '';
    const sigs = BB.BURGER_LIST.filter((b) => b.signature);
    [0, 1].forEach((serie) => sigs.forEach((item) => {
      const c = el('button', 'sig-card');
      c.type = 'button';
      c.dataset.open = item.id;
      c.setAttribute('data-sfx', 'open');
      if (serie) { c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; }
      c.innerHTML = `<div class="vis" data-id="${item.id}"><div class="ph">${icon('i-burger')}</div></div>
        <h3>${esc(BB.t('ti'))} ${esc(BB.tr(item.name))}</h3><p>${esc(BB.tr(item.tagline))}</p>${priceHTML(item)}`;
      row.appendChild(c);
      lazyBurger(c.querySelector('.vis'));
      if (vuIO) vuIO.observe(c); else c.classList.add('is-vu');
    }));
    defilerSignatures(row, sigs.length);
  }

  const SIG_VITESSE = 28; // px par seconde
  function defilerSignatures(row, n) {
    row._n = n;
    if (row._defile) return; // (déjà branché ; un nouveau rendu garde la boucle)
    row._defile = true;
    let pos = row.scrollLeft, last = 0, raf = 0, vu = false, pause = 0, tenu = false;
    // la largeur d'une série : de la 1re carte à sa copie
    const serie = () => { const a = row.children[0], b = row.children[row._n]; return a && b ? b.offsetLeft - a.offsetLeft : 0; };
    const boucler = () => {
      const w = serie();
      if (!w) return;
      if (pos >= w) pos -= w;
      else if (pos < 0) pos += w;
    };
    const tick = (t) => {
      raf = 0;
      if (!vu || !row.closest('.view.is-active')) return; // hors de l'écran ou sur un autre onglet : à l'arrêt
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      if (!tenu && t >= pause) {
        pos += SIG_VITESSE * dt;
        boucler();
        row.scrollLeft = pos;
      }
      raf = requestAnimationFrame(tick);
    };
    const lancer = () => { if (!raf && vu && !BB.reduced) { last = 0; raf = requestAnimationFrame(tick); } };
    BB.on && BB.on('view', (v) => { if (v === 'accueil') lancer(); });
    // la main de l'utilisateur : on s'arrête, on suit, on repart 2,5 s après
    const prendre = () => { tenu = true; };
    const lacher = () => { tenu = false; pause = performance.now() + 2500; pos = row.scrollLeft; };
    row.addEventListener('pointerdown', prendre, { passive: true });
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') prendre(); });
    row.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') lacher(); });
    row.addEventListener('touchstart', prendre, { passive: true });
    row.addEventListener('touchend', lacher, { passive: true });
    row.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') lacher(); }, { passive: true });
    row.addEventListener('focusin', prendre);
    row.addEventListener('focusout', lacher);
    row.addEventListener('scroll', () => {
      if (!tenu && performance.now() >= pause) return; // c'est nous qui faisons défiler
      pos = row.scrollLeft;
      const w = serie();
      if (w && (pos >= w || pos < 1)) { boucler(); row.scrollLeft = pos; } // au doigt aussi, la boucle est sans fin
    }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { vu = es[0].isIntersecting; if (vu) lancer(); }).observe(row);
    } else { vu = true; lancer(); }
  }

  /* ---------- la fiche d'un plat ---------- */
  // sansGluten : des galettes à la place du pain ; steakSeul : le menu enfant pris en steak haché, sans burger
  const sheet = { item: null, double: false, veggie: false, sansGluten: false, steakSeul: false, qty: 1, burger: null, variant: null };
  const variante = () => (sheet.item && sheet.item.variants ? sheet.item.variants.find((v) => v.id === sheet.variant) || sheet.item.variants.find((v) => !v._epuise) || sheet.item.variants[0] : null);
  const ficheEpuisee = () => { const v = variante(); return !!(sheet.item && (sheet.item._epuise || (v && v._epuise))); };

  function unitPrice() {
    const it = sheet.item;
    if (it.variants) return variante().price;
    if (it.cat === 'burgers') return prixBurger(it, sheet.double, sheet.veggie);
    return it.price;
  }
  // le double : un second steak (it.double), ou une seconde galette quand le burger est en galette (+3 €)
  const prixBurger = (it, double, galette) => (!double ? it.price : galette && it.id !== 'vegetario' ? Math.round((it.price + BB.DOUBLE.galette) * 100) / 100 : it.double);
  // le prix d'une ligne du sac, recalculé depuis la carte (jamais celui gardé dans le téléphone) ; null : plat inconnu
  BB.prixLigne = (l) => {
    const it = l && BB.menuItem(l.base);
    if (!it) return null;
    if (l.variant) { const v = it.variants && it.variants.find((x) => x.id === l.variant); return v ? v.price : null; }
    if (it.variants) return null;
    return it.cat === 'burgers' ? prixBurger(it, !!l.double, !!l.veggie) : it.price;
  };
  function optionLabel() {
    const it = sheet.item;
    if (it.cat !== 'burgers' && !it.burger) return '';
    const parts = [];
    if (it.burger && sheet.steakSeul) return BB.t('petiotSteak');
    if (it.cat === 'burgers' && sheet.double) parts.push(BB.t('double'));
    if (it.veggie || it.burger) parts.push(sheet.veggie ? BB.t('galette') : BB.t('steak'));
    if (it.sansGluten && sheet.sansGluten) parts.push(BB.t('sansGluten'));
    return parts.join(' · ');
  }
  function refreshSheet(redraw) {
    const it = sheet.item;
    const isBurger = it.cat === 'burgers';
    $('#p-name').textContent = (isBurger ? (sheet.double ? '' : BB.t('ti') + ' ') : '') + BB.tr(it.name);
    $('#p-tagline').textContent = it.tagline ? BB.tr(it.tagline) : '';
    $('#p-tagline').hidden = !it.tagline;
    $('#p-desc').textContent = isBurger ? BB.burgerDesc(it, BB.lang, sheet.double, sheet.sansGluten, sheet.veggie && it.id !== 'vegetario') : BB.tr(it.desc || '');
    const notes = [];
    if (isBurger || it.sides) notes.push(`<li class="frites">${icon('i-frites')}<span>${esc(BB.tr(BB.SIDES))}</span></li>`);
    // le tampon, à droite du nom : dessiné une fois par langue, montré pour tout ce qui vient avec des frites
    const tp = $('#p-tampon');
    tp.hidden = !(isBurger || it.sides);
    if (!tp.hidden && tp.dataset.lang !== BB.lang) { tp.innerHTML = tamponFrites(); tp.dataset.lang = BB.lang; }
    // le geste (le tampon en bois et son ombre) : un calque de la fiche, au-dessus de l'empreinte
    if (!$('#tampon-geste')) {
      const g = el('div', 'tampon-geste', TAMPONNEUR);
      g.id = 'tampon-geste';
      g.setAttribute('aria-hidden', 'true');
      tp.closest('.sheet-panel').appendChild(g);
    }
    placerGeste();
    if (!tp.dataset.son) {
      tp.dataset.son = '1';
      tp.addEventListener('animationstart', (e) => { if (e.animationName === 'empreinte' && BB.sfx) BB.sfx.play('stamp', { gain: 0.8 }); });
    }
    if (it.raw) notes.push(`<li>${icon('i-lait-cru')}<span>${esc(BB.tr(BB.RAW[it.raw]))}</span></li>`);
    const v = variante();
    const sg = !!it.sansGluten && (sheet.sansGluten || sheet.steakSeul);
    const al = [...new Set([...BB.allergens(it, sg), ...((v && v.allergens) || [])])];
    if (al.length) notes.push(`<li>${icon('i-fromage')}<span>${esc(BB.t(it.allergenesFiche ? 'allergensFiche' : 'allergens', { a: BB.liste(al.map((a) => BB.tr(BB.ALLERGEN_LABELS[a]))) }))}</span></li>`);
    if (sheet.sansGluten && !sheet.steakSeul) notes.push(`<li>${icon('i-feuille')}<span>${esc(BB.t('sansGlutenNote'))}</span></li>`);
    const gr = BB.grossesse(it).filter((k) => !(k === 'charcuterie' && isBurger && sheet.veggie)); // (en galette : plus de chorizo)
    if (gr.length) notes.push(`<li class="enceinte">${icon('al-enceinte')}<span>${esc(BB.t('fGrossesse', { r: BB.liste(gr.map((k) => BB.tr(BB.GROSSESSE_LABELS[k]))) }))}</span></li>`);
    if (it.compoInconnue) notes.push(`<li>${icon('i-fromage')}<span>${esc(BB.t('fInconnuLong'))}</span></li>`);
    if (it.alcool && !(v && v.alcool === false)) notes.push(`<li class="alcool">${icon('i-biere')}<span>${esc(BB.t('alcool'))}</span></li>`);
    $('#p-notes').innerHTML = notes.join('');
    $('#p-count').textContent = String(sheet.qty);
    // un plat (ou une boisson) servi seulement sur place : pas de quantité ni d'ajout, une mention à la place
    const ok = BB.aEmporter(it, v);
    $('#p-qty').hidden = !ok;
    const fini = ok && ficheEpuisee();
    $('#p-add').hidden = !ok;
    $('#p-add').disabled = fini;
    $('#p-surplace').hidden = ok && !fini;
    // servi seulement sur place : la barre garde le prix (les options n'en montrent plus), suivi du pourquoi
    const prixSurPlace = it.price != null || (v && v.price != null) ? BB.fmtPriceL(unitPrice()) + ' · ' : '';
    if (!ok) $('#p-surplace').textContent = it.price != null || it.variants ? prixSurPlace + BB.t('emporterNon') : BB.t('surPlaceLong');
    if (fini) $('#p-surplace').textContent = BB.t('epuise');
    const prix = $('#p-price'), total = BB.fmtPriceL(unitPrice() * sheet.qty);
    if (prix.textContent !== total) {
      const avant = prix.textContent;
      prix.textContent = total;
      if (avant) { prix.classList.remove('maj'); void prix.offsetWidth; prix.classList.add('maj'); }
    }
    // options
    const opts = $('#p-options');
    opts.innerHTML = '';
    if (isBurger) opts.appendChild(seg('format', [['ti', BB.t('ti') + ' ' + BB.tr(it.name)], ['double', BB.tr(it.name) + ' ' + BB.t('double').toLowerCase()]], sheet.double ? 'double' : 'ti', (v) => { sheet.double = v === 'double'; refreshSheet(true); }));
    if (it.variants) opts.appendChild(choix(it));
    // le menu enfant : le burger Lo Petiot, ou un steak haché tout seul
    if (it.burger) opts.appendChild(seg('formule', [['burger', BB.t('petiotBurger')], ['steak', BB.t('petiotSteak')]], sheet.steakSeul ? 'steak' : 'burger', (v) => { sheet.steakSeul = v === 'steak'; refreshSheet(true); }));
    if ((it.veggie || it.burger) && !sheet.steakSeul) opts.appendChild(seg('patty', [['steak', BB.t('steakShort')], ['galette', BB.t('galetteShort')]], sheet.veggie ? 'galette' : 'steak', (v) => { sheet.veggie = v === 'galette'; refreshSheet(true); }, it.id === 'vegetario'));
    if (it.sansGluten && !sheet.steakSeul) opts.appendChild(seg('pain', [['pain', BB.t('painShort')], ['sansGluten', BB.t('sansGlutenShort')]], sheet.sansGluten ? 'sansGluten' : 'pain', (v) => { sheet.sansGluten = v === 'sansGluten'; refreshSheet(true); }));
    if (redraw) drawSheetVisual();
  }
  // le choix d'une bière, d'un vin, d'un soft : une liste de boutons radio (clavier et lecteurs d'écran natifs).
  // Pas de prix dans les options : seul le bouton « Ajouter » (la barre du bas) donne le total, et suit chaque choix.
  function choix(it) {
    const f = el('fieldset', 'choix');
    const cur = variante();
    f.innerHTML = `<legend>${esc(BB.t('choix'))}</legend>` + it.variants.map((v) => `<label class="choix-opt">
        <input type="radio" name="variante" value="${esc(v.id)}"${v === cur ? ' checked' : ''}${v._epuise ? ' disabled' : ''}>
        <span class="c-nom">${esc(BB.tr(v.name))}${v._epuise ? ` <em class="c-epuise">${esc(BB.t('epuiseCourt'))}</em>` : ''}${v.surPlace && !it.surPlace ? ` <em class="c-surplace">${esc(BB.t('surPlaceVariante'))}</em>` : ''}</span>${v.desc ? `<span class="c-desc">${esc(BB.tr(v.desc)).replace(/(\d) %/g, '$1\u00a0%')}</span>` : ''}</label>`).join('');
    f.addEventListener('change', (e) => {
      if (!e.target.matches('input[name="variante"]')) return;
      sheet.variant = e.target.value;
      const v = variante();
      if (sheet.burger && sheet.burger.setVariant && v) sheet.burger.setVariant(v.teinte || v.id, BB.tr(v.name));
      BB.sfx && BB.sfx.play('tab', { i: it.variants.findIndex((x) => x.id === sheet.variant) });
      refreshSheet(false); // (une boisson du restaurant seulement : plus d'ajout au sac)
    });
    return f;
  }
  function seg(name, choices, value, onChange, lockOnly) {
    const s = el('div', 'seg');
    s.setAttribute('role', 'radiogroup');
    choices.forEach(([v, label], i) => {
      if (lockOnly && v !== 'galette') return;
      const b = el('button', null, `<span>${esc(label)}</span>`);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(v === value || !!lockOnly));
      b.setAttribute('data-sfx', 'tab');
      b.dataset.sfxI = String(i + 1);
      b.addEventListener('click', () => { if (v !== value) onChange(v); });
      s.appendChild(b);
    });
    return s;
  }
  function drawSheetVisual() {
    const vis = $('#p-visual');
    if (sheet.burger) { try { sheet.burger.destroy(); } catch (e) { /* */ } live.delete(sheet.burger); sheet.burger = null; }
    const it = sheet.item;
    // la vignette d'attente posée à l'ouverture (même plat) reste en place : pas d'éclair
    const garde = vis.querySelector('img.attente:not(.fin)');
    vis.innerHTML = '';
    const garder = () => { if (garde && garde.dataset.id === it.id) vis.appendChild(garde); };
    const isBurger = (it.cat === 'burgers' || it.burger) && !sheet.steakSeul;
    if (it.burger && sheet.steakSeul) { drawSteak(vis); return; } // le Petiot pris en steak haché : l'assiette du steak
    if (!moteurPret() && BB.VIGNETTES && BB.VIGNETTES[it.id]) {
      // le moteur 3D se charge : la vignette en attendant, le plat se compose dès qu'il est là
      vis.classList.remove('small');
      vis.classList.add('vis');
      vis.innerHTML = '';
      garder();
      attente(vis, it, true);
      const id = it.id;
      chargerMoteur().then(() => { if (sheet.item && sheet.item.id === id && !$('#sheet-product').hidden) drawSheetVisual(); });
      return;
    }
    const plat = !isBurger && BB.Plat && BB.hasPlat && BB.hasPlat(it.id);
    vis.classList.toggle('small', !isBurger && !plat);
    if (plat) {
      const cat = BB.CATS.find((c) => c.id === it.cat);
      vis.innerHTML = `<div class="ph">${icon(cat ? cat.icon : 'i-burger')}</div>`;
      vis.classList.add('vis');
      sonsJusqua = performance.now() + 12000;
      garder();
      attente(vis, it);
      sheet.burger = mountPlat(vis, it, { size: 'hero', labels: true, interactive: true, autoplay: true, float: false, variant: teinteDe(it, variante()), onEvent: evFiche });
    } else if (isBurger) {
      vis.innerHTML = `<div class="ph">${icon('i-burger')}</div>`;
      vis.classList.add('vis');
      sonsJusqua = performance.now() + 12000;
      garder();
      attente(vis, it);
      sheet.burger = mountBurger(vis, it, { size: 'hero', labels: true, interactive: true, autoplay: true, shadows: false, float: false, onEvent: evFiche }, { double: sheet.double, veggie: sheet.veggie || it.id === 'vegetario', sansGluten: sheet.sansGluten });
    } else {
      const cat = BB.CATS.find((c) => c.id === it.cat);
      vis.innerHTML = `<div class="ph">${icon(cat ? cat.icon : 'i-burger')}</div>`;
      vis.classList.add('vis');
    }
  }

  function drawSteak(vis) {
    const steak = byId.get('steak-hache');
    vis.innerHTML = `<div class="ph">${icon('i-steak')}</div>`;
    vis.classList.remove('small');
    vis.classList.add('vis');
    if (!moteurPret()) { chargerMoteur().then(() => { if (sheet.steakSeul && !$('#sheet-product').hidden) drawSheetVisual(); }); return; }
    sheet.burger = mountPlat(vis, steak, { size: 'hero', labels: true, interactive: true, autoplay: true, float: false, onEvent: evFiche });
  }

  function openSheet(id) {
    const it = byId.get(id);
    if (!it || !ouvrable(it)) return;
    if (BB.restoApi && BB.restoApi.stats) BB.restoApi.stats.compter('vue', it.id); // (anonyme : un compte par plat et par jour)
    sheet.item = it;
    // une boisson : la première qui part à emporter (sinon la première de la liste)
    sheet.variant = it.variants ? (it.variants.find((v) => !v.surPlace) || it.variants[0]).id : null;
    const pb = document.querySelector('#sheet-product .p-body');
    if (pb) pb.scrollTop = 0;
    sheet.double = false;
    sheet.veggie = it.id === 'vegetario';
    sheet.sansGluten = false;
    sheet.steakSeul = false;
    sheet.qty = 1;
    refreshSheet(false);
    BB.openSheet('#sheet-product', () => {
      clearTimeout(sheet.montage);
      if (sheet.burger) { try { sheet.burger.destroy(); } catch (e) { /* */ } live.delete(sheet.burger); sheet.burger = null; }
    });
    placerGeste(); // la fiche est affichée : le tampon se cale sur l'empreinte
    // la fiche glisse d'abord, sa vignette toute prête dedans ; le plat en 3D se monte une fois qu'elle est en place
    // (tout le calcul du montage tombait sur la première image de la glissade)
    clearTimeout(sheet.montage);
    if (!dessine(it)) { drawSheetVisual(); return; } // (rien à monter : l'icône de la rubrique, tout de suite)
    const vis = $('#p-visual');
    if (sheet.burger) { try { sheet.burger.destroy(); } catch (e) { /* */ } live.delete(sheet.burger); sheet.burger = null; }
    vis.innerHTML = '';
    vis.classList.remove('small');
    vis.classList.add('vis');
    attente(vis, it, true);
    sheet.montage = setTimeout(() => {
      if (sheet.item === it && !$('#sheet-product').hidden) drawSheetVisual();
    }, BB.reduced ? 0 : 470);
  }
  BB.openProduct = openSheet;

  function initSheet() {
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-open]');
      if (b) openSheet(b.dataset.open);
    });
    $('#p-qty').addEventListener('click', (e) => {
      const b = e.target.closest('[data-step]');
      if (!b || !sheet.item) return;
      sheet.qty = BB.clamp(sheet.qty + Number(b.dataset.step), 1, 20);
      refreshSheet(false);
    });
    $('#p-add').addEventListener('click', () => {
      const it = sheet.item;
      if (!it || ficheEpuisee()) return;
      const v = variante();
      if (!BB.aEmporter(it, v)) return;
      const steakSeul = !!it.burger && sheet.steakSeul;
      const veggie = sheet.veggie && !steakSeul, sansGluten = !!it.sansGluten && sheet.sansGluten && !steakSeul;
      BB.shop.add({
        id: it.id + (v ? ':' + v.id : '') + (sheet.double ? ':double' : '') + (veggie ? ':galette' : '') + (sansGluten ? ':sans-gluten' : '') + (steakSeul ? ':steak' : ''),
        variant: v ? v.id : null,
        name: v ? BB.tr(v.name) : (it.cat === 'burgers' && !sheet.double ? BB.t('ti') + ' ' : '') + BB.tr(it.name),
        nameObj: it.name, base: it.id, option: optionLabel(), double: sheet.double, veggie, sansGluten, steakSeul,
        unit: unitPrice(), qty: sheet.qty,
      });
      BB.sfx.play('add');
      BB.closeSheet('#sheet-product');
    });
  }

  /* ---------- « Ce qu'il y a dans le pain » (accueil, « Nous ») : le Ti' Mefia Te du moteur 3D, en éclaté ----------
     Le moteur ne se charge qu'à l'approche du bloc ; le burger se compose, s'écarte en étiquetant ses ingrédients et se
     ré-assemble, en boucle tant qu'il est à l'écran (à l'arrêt sinon). En attendant : sa vignette. */
  function terroir3D() {
    const host = document.getElementById('tf-burger');
    if (!host || !('IntersectionObserver' in window)) return;
    let b = null;
    const monterB = () => {
      if (b) return;
      const it = byId.get('mefia-te');
      if (!it) return;
      b = mountBurger(host, it, { size: 'hero', labels: true, interactive: true, autoplay: !BB.reduced, float: true, shadows: true });
      if (b) { host.classList.add('is-3d'); if (BB.reduced) b.explode = 1; }
    };
    new IntersectionObserver((es) => {
      const vu = es[0].isIntersecting;
      if (vu && !b) chargerMoteur().then(monterB);
      else if (b && !BB.reduced) { if (vu) b.play(); else b.stop(); }
    }, { rootMargin: '300px 0px' }).observe(host);
  }

  BB.carte = {
    init() {
      try { document.fonts.load("12px 'Alfa Slab One'"); } catch (e) { /* la police du tampon, chargée d'avance */ }
      // le moteur 3D se charge quand on s'arrête sur la carte (2,5 s sans défiler), jamais en plein défilement
      let planMoteur = 0;
      const planifier = () => { if (moteur) return; clearTimeout(planMoteur); planMoteur = setTimeout(chargerMoteur, 2500); };
      BB.on('view', (v) => { if (v === 'carte') planifier(); else clearTimeout(planMoteur); });
      const scMoteur = document.getElementById('carte-scroll');
      if (scMoteur) scMoteur.addEventListener('scroll', planifier, { passive: true });
      if (!BB.VIGNETTES) chargerMoteur(); // pas de vignettes : le moteur tout de suite
      document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('[data-open]')) chargerMoteur(); }, { passive: true });
      // les réglages du comptoir (prix, épuisés, masqués, allergènes) avant le premier rendu
      if (BB.restoApi) BB.restoApi.carte.appliquer();
      renderChips();
      renderMenu();
      renderFiltres();
      appliquerFiltres();
      initFiltres();
      renderSignatures();
      terroir3D();
      spy();
      initSheet();
      BB.on('lang', () => {
        renderChips(); renderMenu(); renderFiltres(); appliquerFiltres(); renderSignatures();
        if (sheet.item && !$('#sheet-product').hidden) refreshSheet(false);
        live.forEach((b) => b.setLang && b.setLang(BB.lang));
      });
      // les dessins de burgers arrivent (script chargé tard) : on remonte les cartes
      BB.on('burgers-ready', () => { renderMenu(); appliquerFiltres(); renderSignatures(); });
      // un réglage change au comptoir (un autre onglet ; PROD : une notification du serveur) : la carte suit,
      // et un épuisé de minuit tombe tout seul au premier rafraîchissement du lendemain
      if (BB.restoApi) {
        const suivre = () => {
          BB.restoApi.carte.appliquer();
          renderMenu(); appliquerFiltres(); renderSignatures();
          if (sheet.item && !$('#sheet-product').hidden) refreshSheet(false);
        };
        BB.restoApi.carte.onChange(suivre);
        let jour = BB.restoApi.aujourdhui();
        setInterval(() => { if (BB.restoApi.aujourdhui() !== jour) { jour = BB.restoApi.aujourdhui(); suivre(); } }, 60000);
      }
    },
  };
})();
