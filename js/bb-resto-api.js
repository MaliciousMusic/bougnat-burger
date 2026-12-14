/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — le restaurant : UNE porte d'entrée pour le site (la carte, le sac, la réservation)
   et pour le comptoir (dépôt privé bougnat-comptoir, qui en garde une copie). Même principe que BB.fidApi : tout répond par des promesses.
   · MAQUETTE : tout est gardé dans le navigateur (localStorage) ; sur un même appareil, le site et le comptoir
     voient donc les mêmes données (deux onglets suffisent pour essayer : une commande passée sur le site
     sonne au comptoir).
   · PROD : remplacer le corps des fonctions par le serveur du restaurant (les modules : caisse, réservation,
     SMS…), par exemple :
       commandes.creer     POST  /api/commandes                 (le site, après le paiement Stripe)
       commandes.liste     GET   /api/commandes?depuis=…        (admin)
       commandes.statut    PATCH /api/commandes/:id  { statut } (admin ; « prête » envoie le SMS au client)
       resas.creer         POST  /api/reservations              (le site, ou le comptoir pour un appel)
       resas.liste         GET   /api/reservations?du=…&au=…    (admin)
       resas.statut        PATCH /api/reservations/:id { statut } (admin ; confirmée / refusée : SMS)
       carte.reglages      GET   /api/carte/reglages            (public : prix, épuisés, masqués, allergènes)
       carte.regler        PUT   /api/carte/reglages/:plat      (admin)
       reglages            GET/PUT /api/reglages                (pause des commandes en ligne)
       sms.campagnes       GET/POST/DELETE /api/sms/campagnes   (admin ; le serveur envoie à l'heure dite)
       sms.envoyer         POST  /api/sms { type, messages }    (admin : par Brevo ; déjà prêt, voir SMS_ENVOI plus bas)
       sms.expediteur      GET   /api/sms                       (admin : le nom d'expéditeur réglé sur le serveur)
     onChange se branche alors sur des notifications du serveur (SSE ou WebSocket) au lieu de l'événement « storage ».
   · SÉCURITÉ : ce que le serveur DOIT faire en PROD (la maquette croit le navigateur ; le serveur, jamais) :
     - Tout ce qui vient du site est tapé par n'importe qui : types vérifiés, longueurs bornées (nom 40, téléphone
       20, note 240), id / statut / cree / maj / imprime jamais repris du client ; gardé comme du texte, jamais
       interprété (requêtes SQL préparées, pas de HTML) ; le comptoir l'échappe à l'affichage (esc d'admin.js).
     - Commande : prix et total RECALCULÉS au serveur depuis la carte et ses réglages (ids de plats et de variantes
       vérifiés ; épuisés, masqués, « sur place seulement » refusés ; quantités entières de 1 à 20, 30 lignes au
       plus), créneau revérifié (jour ouvert, pas de retrait le vendredi ni le samedi soir, 30 min de préparation,
       pause, plafond des commandes en cuisine). La commande n'existe qu'après le webhook Stripe signé
       (checkout.session.completed, signature vérifiée), jamais sur la seule parole du navigateur.
     - Réservation : jour et heure parmi les créneaux ouverts, couverts de 1 à BB.INFO.maxGuests (au-delà : le
       téléphone), capacité du service vérifiée au serveur.
     - Contre les abus : limites par IP et par numéro (par ex. 5 commandes et 5 réservations par heure et par IP,
       3 demandes en attente par numéro), Cloudflare Turnstile sur les formulaires si ça déborde, mobile valide.
     - Le suivi côté client (le ticket qui passe à « Prête », la réservation « Confirmée ») : à la création, le
       serveur rend un jeton secret (128 bits, crypto) et le client ne lit que SA commande avec. Jamais de
       GET /api/commandes/B-102 ouvert : les numéros se suivent (et les R-XXXX n'ont que 20 bits), n'importe qui
       lirait les noms et téléphones des autres.
     - Les appels « admin » exigent la session du comptoir (derrière Cloudflare Access ; cookie HttpOnly, Secure,
       SameSite=Strict) et vérifient l'en-tête Origin (pas de requête forgée par un autre site) ; le public ne fait
       que lire carte.reglages et la pause.
     - RGPD : nom et téléphone sont des données personnelles, pour cette commande ou réservation seulement : effacés
       ou anonymisés après quelques mois (la maquette garde 60 jours de commandes, 90 de réservations), numéros du
       journal des SMS masqués, durées écrites dans la politique de confidentialité et le registre des traitements.
     - Les SMS ne partent que par functions/api/sms.js du comptoir : la clé Brevo ne va jamais dans un navigateur.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const K = { cmd: 'commandes', resa: 'resas', carte: 'carte-reglages', plats: 'carte-plats', regl: 'reglages', camp: 'sms-campagnes', journal: 'sms-journal', stats: 'stats', equipe: 'equipe' };

  const lire = (k, d) => BB.store.get(k, d) || d;
  const ecrire = (k, v) => BB.store.set(k, v);
  const copie = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));
  const ok = (v) => Promise.resolve(copie(v));
  const non = (msg) => Promise.reject(new Error(msg));
  const maintenant = () => new Date().toISOString();
  const telNorm = (v) => String(v || '').replace(/[^\d+]/g, '').replace(/^\+33/, '0').replace(/\D/g, '');
  // le jour à Paris, AAAA-MM-JJ (les épuisés « du jour » et la numérotation des commandes en dépendent)
  const jourDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const aujourdhui = () => jourDe(BB.parisNow ? BB.parisNow() : new Date());
  // n caractères tirés au hasard (crypto, sans biais : les octets au-delà de 247 sont rejetés, 248 = 8 × 31)
  const alea = (n) => {
    const A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    let s = '';
    while (s.length < n) {
      const r = new Uint8Array(n * 2);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(r); else r.forEach((_, i) => { r[i] = Math.random() * 256; });
      for (const b of r) if (b < 248 && s.length < n) s += A[b % A.length];
    }
    return s;
  };
  // un texte tapé par le client : borné (le serveur refait ce contrôle, voir plus haut)
  const texte = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  function changer(cle, id, fn) {
    const l = lire(cle, []);
    const x = l.find((o) => o.id === id);
    if (!x) return non('introuvable');
    const r = fn(x);
    if (r instanceof Error) return Promise.reject(r);
    x.maj = maintenant();
    ecrire(cle, l);
    return ok(x);
  }
  const ecoute = (cles, fn) => window.addEventListener('storage', (e) => { if (cles.some((k) => e.key === 'bb:' + k)) fn(); });

  /* ---------- Les commandes à emporter ----------
     { id: 'B-101', cree, maj, statut, nom, tel, retrait: { jour, heure }, lignes: [{ qty, nom, option, unit }],
       note, total, alcool, imprime (nombre de tickets sortis), lang }
     statut : nouvelle → cuisine → prete → retiree ; ou annulee */
  const STATUTS_CMD = ['nouvelle', 'cuisine', 'prete', 'retiree', 'annulee'];
  const commandes = {
    STATUTS: STATUTS_CMD,
    creer(c) {
      const l = lire(K.cmd, []);
      const jour = aujourdhui();
      // le numéro du jour : B-101, B-102… (court, facile à crier au comptoir)
      const duJour = l.filter((o) => jourDe(new Date(o.cree)) === jour).length;
      const cmd = Object.assign({ note: '', alcool: false, lang: 'fr' }, copie(c), {
        id: 'B-' + (101 + duJour), cree: maintenant(), maj: maintenant(), statut: 'nouvelle', imprime: 0, tel: telNorm(c.tel).slice(0, 20),
        nom: texte(c.nom, 40), note: texte(c.note, 240),
      });
      l.push(cmd);
      // on garde 60 jours de commandes dans la maquette
      const limite = Date.now() - 60 * 86400000;
      ecrire(K.cmd, l.filter((o) => new Date(o.cree).getTime() > limite));
      return ok(cmd);
    },
    get(id) { return ok(lire(K.cmd, []).find((o) => o.id === id) || null); },
    liste() { return ok(lire(K.cmd, []).slice().sort((a, b) => b.cree.localeCompare(a.cree))); },
    statut(id, s) {
      if (!STATUTS_CMD.includes(s)) return non('statut inconnu');
      return changer(K.cmd, id, (o) => { o.statut = s; });
    },
    imprimee(id) { return changer(K.cmd, id, (o) => { o.imprime = (o.imprime || 0) + 1; }); },
    onChange(fn) { ecoute([K.cmd], fn); },
  };

  /* ---------- Les réservations ----------
     { id: 'R-XXXX', cree, maj, statut, nom, tel, jour, heure, couverts, note, source: 'site' | 'telephone' }
     statut : demande → confirmee → venue ; ou refusee, annulee, absente */
  const STATUTS_RESA = ['demande', 'confirmee', 'venue', 'refusee', 'annulee', 'absente'];
  const resas = {
    STATUTS: STATUTS_RESA,
    creer(r) {
      const l = lire(K.resa, []);
      const resa = Object.assign({ note: '', source: 'site' }, copie(r), {
        id: 'R-' + alea(4), cree: maintenant(), maj: maintenant(), tel: telNorm(r.tel).slice(0, 20), couverts: Math.max(1, Math.min(60, Math.round(Number(r.couverts) || 1))),
        nom: texte(r.nom, 40), note: texte(r.note, 240),
        statut: r.source === 'telephone' ? 'confirmee' : 'demande',
      });
      l.push(resa);
      const limite = jourDe(new Date(Date.now() - 90 * 86400000));
      ecrire(K.resa, l.filter((o) => o.jour >= limite));
      return ok(resa);
    },
    get(id) { return ok(lire(K.resa, []).find((o) => o.id === id) || null); },
    liste() { return ok(lire(K.resa, []).slice().sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure))); },
    statut(id, s) {
      if (!STATUTS_RESA.includes(s)) return non('statut inconnu');
      return changer(K.resa, id, (o) => { o.statut = s; });
    },
    onChange(fn) { ecoute([K.resa], fn); },
  };

  /* ---------- Les réglages de la carte ----------
     Par plat : { price, double, variants: { id: { price, epuise } }, epuise: 'AAAA-MM-JJ', cache: true, allergenes: [...] }
     « Épuisé » vaut pour le jour où on l'a coché : le lendemain, le plat revient tout seul.
     Les prix d'origine restent dans bb-data.js ; un réglage les remplace sans les effacer. */
  const tous = () => [...(BB.BURGER_LIST || []), ...(BB.MENU_OTHER || [])];
  // la carte telle que bb-data.js la donne : de quoi tout rétablir
  const ORIG = { burgers: (BB.BURGER_LIST || []).slice(), autres: (BB.MENU_OTHER || []).slice(), prix: {} };
  tous().forEach((it) => {
    ORIG.prix[it.id] = { price: it.price, double: it.double, variants: (it.variants || []).reduce((o, v) => { o[v.id] = v.price; return o; }, {}), allergens: it.allergens };
  });
  // les photos d'origine (bb-data.js) : une photo posée au comptoir les remplace, sans les effacer
  const PHOTOS0 = Object.assign({}, BB.PHOTOS || {});
  const NOM_MAX = 50, DESC_MAX = 220;
  const carte = {
    // les réglages de tous les plats
    reglages() { return ok(lire(K.carte, {})); },
    /* Les plats ajoutés au comptoir (un burger du mois, un dessert de saison…) :
       [{ id: 'n-XXXXX', cat, nom, desc, price, surPlace, cree }] — ils prennent place dans leur rubrique, sur le site. */
    plats() { return ok(lire(K.plats, [])); },
    ajouter(p) {
      const nom = texte(p && p.nom, NOM_MAX);
      const price = Math.round(Number(p && p.price) * 100) / 100;
      if (!nom) return non('Il faut un nom');
      if (!(price > 0 && price < 1000)) return non('Prix invalide');
      const cats = (BB.CATS || []).map((c) => c.id).filter((c) => c !== 'burgers');
      const cat = cats.includes(p.cat) ? p.cat : cats[0];
      const l = lire(K.plats, []);
      const n = { id: 'n-' + alea(5).toLowerCase(), cat, nom, desc: texte(p.desc, DESC_MAX), price, surPlace: !!p.surPlace, cree: maintenant() };
      l.push(n);
      ecrire(K.plats, l);
      return ok(n);
    },
    retirer(id) { ecrire(K.plats, lire(K.plats, []).filter((x) => x.id !== id)); const all = lire(K.carte, {}); delete all[id]; ecrire(K.carte, all); return ok(true); },
    origine(id) { const p = lire(K.plats, []).find((x) => x.id === id); return copie(ORIG.prix[id] || (p ? { price: p.price } : null)); },
    // tous les plats (ceux de la carte, puis ceux ajoutés au comptoir, marqués nouveau)
    tous() {
      return [...ORIG.burgers, ...ORIG.autres, ...lire(K.plats, []).map((p) => ({ id: p.id, cat: p.cat, name: { fr: p.nom, en: p.nom }, desc: p.desc ? { fr: p.desc } : undefined, price: p.price, surPlace: p.surPlace, nouveau: true }))];
    },
    regler(id, r) {
      const all = lire(K.carte, {});
      const v = Object.assign({}, all[id] || {}, r);
      Object.keys(v).forEach((k) => { if (v[k] == null || v[k] === false) delete v[k]; });
      if (v.variants) { Object.keys(v.variants).forEach((k) => { const x = v.variants[k]; Object.keys(x).forEach((j) => { if (x[j] == null || x[j] === false) delete x[j]; }); if (!Object.keys(x).length) delete v.variants[k]; }); if (!Object.keys(v.variants).length) delete v.variants; }
      if (Object.keys(v).length) all[id] = v; else delete all[id];
      ecrire(K.carte, all);
      return ok(all[id] || null);
    },
    retablir(id) { const all = lire(K.carte, {}); delete all[id]; ecrire(K.carte, all); return ok(true); },
    estEpuise: (r) => !!(r && r.epuise === aujourdhui()),
    aujourdhui,
    /* sur le site : applique les réglages aux plats (prix, épuisés, masqués, allergènes) ; rappelable à chaud */
    appliquer() {
      const R = lire(K.carte, {});
      const j = aujourdhui();
      [...ORIG.burgers, ...ORIG.autres].forEach((it) => {
        const o = ORIG.prix[it.id], r = R[it.id] || {};
        it.price = r.price != null ? r.price : o.price;
        if (it.cat === 'burgers') it.double = r.double != null ? r.double : o.double;
        (it.variants || []).forEach((v) => {
          const rv = (r.variants || {})[v.id] || {};
          v.price = rv.price != null ? rv.price : o.variants[v.id];
          v._epuise = rv.epuise === j;
        });
        it._epuise = r.epuise === j || (!!it.variants && it.variants.every((v) => v._epuise));
        it._allergenes = Array.isArray(r.allergenes) ? r.allergenes.slice() : null;
        // le nom et la description réécrits au comptoir (en français ; les autres langues gardent l'original)
        if (!it._nom0) { it._nom0 = it.name; it._desc0 = it.desc; }
        it.name = r.nom ? Object.assign({}, it._nom0, { fr: r.nom }) : it._nom0;
        it.desc = r.desc ? Object.assign({}, it._desc0 || {}, { fr: r.desc }) : it._desc0;
        if (BB.PHOTOS) { if (r.photo) BB.PHOTOS[it.id] = r.photo; else if (PHOTOS0[it.id]) BB.PHOTOS[it.id] = PHOTOS0[it.id]; else delete BB.PHOTOS[it.id]; }
      });
      // les plats ajoutés au comptoir, à la suite de leur rubrique
      const nouveaux = lire(K.plats, []).map((p) => {
        const r = R[p.id] || {};
        const it = { id: p.id, cat: p.cat, name: { fr: r.nom || p.nom, en: r.nom || p.nom }, desc: (r.desc || p.desc) ? { fr: r.desc || p.desc, en: r.desc || p.desc } : undefined,
          price: r.price != null ? r.price : p.price, surPlace: !!p.surPlace, nouveau: true, _epuise: r.epuise === j, _allergenes: Array.isArray(r.allergenes) ? r.allergenes.slice() : null };
        if (BB.PHOTOS) { if (r.photo) BB.PHOTOS[p.id] = r.photo; else delete BB.PHOTOS[p.id]; }
        return it;
      });
      const garde = (it) => !(R[it.id] && R[it.id].cache);
      if (BB.BURGER_LIST) { BB.BURGER_LIST.length = 0; ORIG.burgers.filter(garde).forEach((it) => BB.BURGER_LIST.push(it)); }
      if (BB.MENU_OTHER) { BB.MENU_OTHER.length = 0; [...ORIG.autres, ...nouveaux].filter(garde).forEach((it) => BB.MENU_OTHER.push(it)); }
      if (BB.menuItemsChanged) BB.menuItemsChanged();
    },
    onChange(fn) { ecoute([K.carte, K.plats], fn); },
  };
  // les allergènes réglés au comptoir remplacent ceux déduits de la recette
  if (BB.allergens && !BB.allergens._regle) {
    const deduits = BB.allergens;
    BB.allergensDeduits = deduits;
    // (sansGluten : un burger servi entre deux galettes, sans le gluten du pain)
    BB.allergens = (item, sansGluten) => (item && Array.isArray(item._allergenes) ? item._allergenes.filter((k) => !(sansGluten && k === 'gluten')) : deduits(item, sansGluten));
    BB.allergens._regle = true;
  }

  /* ---------- Les réglages du restaurant ----------
     pause : jusqu'à quand les commandes en ligne sont suspendues (ISO), ou 'service' (jusqu'à la reprise manuelle)
     fermetures : les fermetures exceptionnelles posées au comptoir (congés, jour férié, soirée privatisée…) :
       [{ id, du: 'AAAA-MM-JJ', au: 'AAAA-MM-JJ', service: 'tout' | 'midi' | 'soir', motif }]
       Le site les applique partout (horaires, réservation, retrait à emporter) : BB.servicesDu (bb-hours.js).
       PROD : GET/POST/DELETE /api/reglages/fermetures (admin pour écrire ; lecture publique). */
  // les horaires et la capacité d'origine (bb-data.js) : un réglage du comptoir les remplace, sans les effacer
  const INFO0 = BB.INFO ? copie({ hours: BB.INFO.hours, tableSlots: BB.INFO.tableSlots, emporter: BB.INFO.emporter, maxGuests: BB.INFO.maxGuests, groupFrom: BB.INFO.groupFrom }) : null;
  const HH = /^([01]\d|2[0-3]):[0-5]\d$/;
  const mn = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  // les heures de réservation d'un service : de l'ouverture à une demi-heure avant la fermeture, toutes les 30 min
  const creneaux = (a, b) => { const o = []; for (let m = mn(a); m <= mn(b) - 30; m += 30) o.push(hm(m)); return o; };
  const reglages = {
    get() { return ok(lire(K.regl, {})); },
    /* Les horaires de la semaine : { 0..6: [['11:30', '14:00'], ['18:30', '22:00']] } (0 = dimanche ; [] = fermé).
       null : ceux de bb-data.js. */
    horaires() { return copie(lire(K.regl, {}).horaires || (INFO0 && INFO0.hours)); },
    reglerHoraires(h) {
      const out = {};
      for (let d = 0; d < 7; d++) {
        const l = (h && h[d]) || [];
        out[d] = [];
        for (const [a, b] of l) {
          if (!HH.test(a) || !HH.test(b) || mn(b) <= mn(a)) return non(`Horaires invalides (${['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d]})`);
          out[d].push([a, b]);
        }
        out[d].sort((x, y) => mn(x[0]) - mn(y[0]));
      }
      const r = lire(K.regl, {}); r.horaires = out; ecrire(K.regl, r); appliquerInfo(); return ok(out);
    },
    /* La capacité : { couverts: { midi, soir } (couverts au plus par service ; 0 = sans limite), attente (min de préparation
       d'une commande), maxEnCours (commandes en cuisine au-delà desquelles on appelle), soirFerme ([jours sans retrait
       le soir]), maxGuests (couverts d'une réservation en ligne), groupFrom (à partir de combien on appelle) } */
    capacite() {
      const c = lire(K.regl, {}).capacite || {};
      const e = (INFO0 && INFO0.emporter) || {};
      return { couverts: Object.assign({ midi: 0, soir: 0 }, c.couverts), attente: c.attente != null ? c.attente : e.attente, maxEnCours: c.maxEnCours != null ? c.maxEnCours : e.maxEnCours,
        soirFerme: c.soirFerme || e.soirFerme || [], maxGuests: c.maxGuests || (INFO0 && INFO0.maxGuests), groupFrom: c.groupFrom || (INFO0 && INFO0.groupFrom) };
    },
    reglerCapacite(c) {
      const ent = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
      const v = { couverts: { midi: ent(c.couverts && c.couverts.midi, 0, 500), soir: ent(c.couverts && c.couverts.soir, 0, 500) }, attente: ent(c.attente, 5, 120),
        maxEnCours: ent(c.maxEnCours, 1, 50), soirFerme: (c.soirFerme || []).map(Number).filter((d) => d >= 0 && d <= 6), maxGuests: ent(c.maxGuests, 1, 200), groupFrom: ent(c.groupFrom, 2, 200) };
      const r = lire(K.regl, {}); r.capacite = v; ecrire(K.regl, r); appliquerInfo(); return ok(v);
    },
    // les couverts déjà pris (demandes et confirmées) pour un jour et un service
    couvertsPris(jour, svc) {
      return lire(K.resa, []).filter((x) => x.jour === jour && ['demande', 'confirmee', 'venue'].includes(x.statut) && (mn(x.heure) < 16 * 60 ? 'midi' : 'soir') === svc).reduce((s, x) => s + (Number(x.couverts) || 0), 0);
    },
    regler(r) { const v = Object.assign(lire(K.regl, {}), r); Object.keys(v).forEach((k) => v[k] == null && delete v[k]); ecrire(K.regl, v); return ok(v); },
    // les commandes en ligne sont-elles en pause ? → null, ou { jusqua: Date | null }
    pause() {
      const p = lire(K.regl, {}).pause;
      if (!p) return null;
      if (p === 'service') return { jusqua: null };
      const d = new Date(p);
      return d.getTime() > Date.now() ? { jusqua: d } : null;
    },
    // les fermetures à venir (ou en cours), dans l'ordre : lecture immédiate (le site en a besoin pour dessiner)
    fermetures() {
      const auj = aujourdhui();
      return copie((lire(K.regl, {}).fermetures || []).filter((f) => f.au >= auj).sort((a, b) => a.du.localeCompare(b.du)));
    },
    fermer(f) {
      const jour = /^\d{4}-\d{2}-\d{2}$/;
      const du = String(f && f.du || ''), au = String(f && f.au || du);
      if (!jour.test(du) || !jour.test(au) || au < du) return non('Dates de fermeture invalides');
      if (au < aujourdhui()) return non('Cette fermeture est déjà passée');
      const service = ['tout', 'midi', 'soir'].includes(f.service) ? f.service : 'tout';
      const r = lire(K.regl, {});
      const l = (r.fermetures || []).filter((x) => x.au >= aujourdhui());
      const nouv = { id: 'F-' + alea(5), du, au, service, motif: texte(f.motif, 60), cree: maintenant() };
      l.push(nouv);
      r.fermetures = l;
      ecrire(K.regl, r);
      return ok(nouv);
    },
    rouvrir(id) {
      const r = lire(K.regl, {});
      r.fermetures = (r.fermetures || []).filter((x) => x.id !== id);
      ecrire(K.regl, r);
      return ok(true);
    },
    onChange(fn) { ecoute([K.regl], () => { appliquerInfo(); fn(); }); },
  };
  // applique horaires et capacité à BB.INFO (le site et le comptoir lisent BB.INFO) ; au chargement, puis à chaque réglage
  function appliquerInfo() {
    if (!BB.INFO || !INFO0) return;
    const h = reglages.horaires(), c = reglages.capacite();
    Object.keys(BB.INFO.hours).forEach((k) => delete BB.INFO.hours[k]);
    Object.assign(BB.INFO.hours, h);
    const midi = new Set(), soir = new Set();
    Object.values(h).forEach((l) => l.forEach(([a, b]) => creneaux(a, b).forEach((t) => (mn(a) < 16 * 60 ? midi : soir).add(t))));
    BB.INFO.tableSlots.midi = [...midi].sort(); BB.INFO.tableSlots.soir = [...soir].sort();
    Object.assign(BB.INFO.emporter, { attente: c.attente, maxEnCours: c.maxEnCours, soirFerme: c.soirFerme });
    BB.INFO.maxGuests = c.maxGuests; BB.INFO.groupFrom = c.groupFrom;
    BB.INFO.couvertsMax = c.couverts;
  }
  appliquerInfo();

  /* ---------- Les statistiques (anonymes) ----------
     Ce que le site compte, sans rien qui désigne une personne (ni cookie, ni identifiant, ni adresse IP) :
     par jour, les visites, les fiches de plats ouvertes et les ajouts au sac, et l'heure des visites.
     { 'AAAA-MM-JJ': { visites, heures: { 0..23: n }, vues: { plat: n }, ajouts: { plat: n }, resas: n } }
     Les commandes et les réservations, elles, sont déjà gardées : le tableau de bord les croise avec ces comptes.
     PROD : POST /api/stats { type, id } (agrégé au serveur, jamais par visiteur) ; 13 mois de conservation. */
  const stats = {
    compter(type, id) {
      if (!['visite', 'vue', 'ajout', 'resa'].includes(type)) return;
      const all = lire(K.stats, {});
      const j = aujourdhui();
      const d = all[j] || (all[j] = { visites: 0, heures: {}, vues: {}, ajouts: {}, resas: 0 });
      if (type === 'visite') { d.visites++; const h = (BB.parisNow ? BB.parisNow() : new Date()).getHours(); d.heures[h] = (d.heures[h] || 0) + 1; }
      else if (type === 'resa') d.resas++;
      else if (id) { const t = type === 'vue' ? d.vues : d.ajouts; const k = String(id).slice(0, 40); t[k] = (t[k] || 0) + 1; }
      const limite = jourDe(new Date(Date.now() - 400 * 86400000));
      Object.keys(all).forEach((k) => { if (k < limite) delete all[k]; });
      ecrire(K.stats, all);
    },
    jours() { return ok(lire(K.stats, {})); },
    onChange(fn) { ecoute([K.stats], fn); },
  };

  /* ---------- Les clients ----------
     Une fiche par numéro de téléphone, rassemblée depuis les commandes, les réservations et la carte de fidélité :
     { tel, nom, commandes, depense, couverts, resas, venues, absences, premier, dernier, plats: { nom: qty }, carte, sms }
     Rien n'est stocké en plus : la fiche se recalcule. RGPD : exporter(tel) rend tout ce qu'on sait d'une personne ;
     oublier(tel) l'efface partout (commandes anonymisées pour la comptabilité, réservations et carte supprimées). */
  const clients = {
    async liste() {
      const C = new Map();
      const fiche = (tel, nom) => {
        const t = telNorm(tel);
        if (!t) return null;
        if (!C.has(t)) C.set(t, { tel: t, nom: '', commandes: 0, depense: 0, couverts: 0, resas: 0, venues: 0, absences: 0, premier: null, dernier: null, plats: {}, carte: null, sms: false });
        const f = C.get(t);
        if (nom && !f.nom) f.nom = nom;
        return f;
      };
      const date = (f, iso) => { if (!iso) return; if (!f.premier || iso < f.premier) f.premier = iso; if (!f.dernier || iso > f.dernier) f.dernier = iso; };
      lire(K.cmd, []).slice().sort((a, b) => b.cree.localeCompare(a.cree)).forEach((c) => {
        const f = fiche(c.tel, c.nom);
        if (!f || c.statut === 'annulee') return;
        f.commandes++; f.depense += Number(c.total) || 0; date(f, c.cree.slice(0, 10));
        (c.lignes || []).forEach((l) => { f.plats[l.nom] = (f.plats[l.nom] || 0) + (Number(l.qty) || 1); });
      });
      lire(K.resa, []).slice().sort((a, b) => b.jour.localeCompare(a.jour)).forEach((r) => {
        const f = fiche(r.tel, r.nom);
        if (!f) return;
        f.resas++;
        if (r.statut === 'venue') { f.venues++; f.couverts += Number(r.couverts) || 0; }
        if (r.statut === 'absente') f.absences++;
        if (['confirmee', 'venue'].includes(r.statut) && r.jour <= aujourdhui()) date(f, r.jour);
      });
      if (BB.fidApi) (await BB.fidApi.toutes()).forEach((k) => {
        const f = fiche(k.tel, [k.prenom, k.nom].filter(Boolean).join(' '));
        if (!f) return;
        f.carte = { id: k.id, points: k.points || 0, passages: (k.passages || []).length };
        f.sms = !!k.sms;
        (k.passages || []).forEach((p) => date(f, String(p.d).slice(0, 10)));
      });
      return [...C.values()];
    },
    async exporter(tel) {
      const t = telNorm(tel);
      return {
        tel: t,
        commandes: lire(K.cmd, []).filter((c) => telNorm(c.tel) === t),
        reservations: lire(K.resa, []).filter((r) => telNorm(r.tel) === t),
        carte: BB.fidApi ? (await BB.fidApi.toutes()).filter((k) => telNorm(k.tel) === t) : [],
        exporte: maintenant(),
      };
    },
    async oublier(tel) {
      const t = telNorm(tel);
      if (!t) return non('Numéro invalide');
      ecrire(K.cmd, lire(K.cmd, []).map((c) => (telNorm(c.tel) === t ? Object.assign({}, c, { nom: 'Client effacé', tel: '', note: '' }) : c)));
      ecrire(K.resa, lire(K.resa, []).filter((r) => telNorm(r.tel) !== t));
      if (BB.fidApi) for (const k of await BB.fidApi.toutes()) if (telNorm(k.tel) === t) await BB.fidApi.supprimer(k.id);
      return ok(true);
    },
  };

  /* ---------- L'équipe (qui entre au comptoir, et pour quoi faire) ----------
     [{ id, nom, role: 'patron' | 'salle' | 'cuisine', code }] — le patron voit tout ; la salle : commandes,
     réservations, fidélité, clients ; la cuisine : commandes et carte (épuisés).
     MAQUETTE : les codes sont gardés dans le navigateur (ils ne protègent rien). PROD : un compte par personne
     derrière Cloudflare Access, le rôle vérifié par le serveur à chaque appel. */
  const ROLES = {
    patron: ['tableau', 'commandes', 'resas', 'clients', 'fidelite', 'carte', 'sms', 'reglages'],
    salle: ['tableau', 'commandes', 'resas', 'clients', 'fidelite'],
    cuisine: ['commandes', 'carte'],
  };
  const EQUIPE0 = [{ id: 'patron', nom: 'François', role: 'patron', code: '2012' }];
  const equipe = {
    ROLES,
    liste() { const l = lire(K.equipe, null); return copie(l && l.length ? l : EQUIPE0); },
    qui(code) { return equipe.liste().find((m) => m.code === String(code || '').trim()) || null; },
    enregistrer(l) {
      const out = (l || []).map((m) => ({ id: m.id || 'e-' + alea(4).toLowerCase(), nom: texte(m.nom, 30), role: ROLES[m.role] ? m.role : 'salle', code: String(m.code || '').replace(/\D/g, '').slice(0, 6) }));
      if (!out.some((m) => m.role === 'patron')) return non('Il faut au moins un patron');
      if (out.some((m) => !m.nom || m.code.length < 4)) return non('Chaque personne : un nom et un code de 4 à 6 chiffres');
      if (new Set(out.map((m) => m.code)).size !== out.length) return non('Deux personnes ont le même code');
      ecrire(K.equipe, out);
      return ok(out);
    },
  };

  /* ---------- Les SMS ----------
     Une campagne : { id, modele, titre, texte, cible, filtre, quand (ISO), repete: 'non' | 'semaine', statut, cree, envois: [{ d, nb }] }
     statut : programmee → envoyee ; ou annulee. filtre : à qui (les cartes inscrites aux SMS, triées par
     passages ; voir ad-sms.js du comptoir) : { parmi: 'tous' | 'cadeau' | 'complete', min, venus, absents, top },
     réévalué à chaque envoi (une campagne de chaque semaine suit les cartes du moment).
     Le journal garde les derniers SMS partis : { d, tel, texte, type, ok, erreur? }.

     L'ENVOI. SMS_ENVOI est l'interrupteur :
       null        MAQUETTE : rien ne part, les SMS s'écrivent seulement dans le journal (la démo) ;
       '/api/sms'  PROD : la fonction du comptoir (comptoir/functions/api/sms.js, sur Cloudflare Pages, derrière
                   Cloudflare Access) envoie par Brevo, au nom du restaurant (l'expéditeur est réglé côté serveur).
     POST /api/sms { type, messages: [{ tel, texte }] } → { envoyes, refuses, resultats: [{ tel, ok, id | erreur }] },
     par paquets de 40 (une fonction Cloudflare gratuite ne fait que 50 appels sortants). type 'offre' (ou 'test'
     d'une offre) = SMS commercial : refusé hors des heures d'envoi, et finit par « STOP au [STOP_CODE] », que
     Brevo remplace par son numéro court. 'commande' et 'resa' = SMS de service : à toute heure, sans STOP. */
  const SMS_ENVOI = null;
  const SMS_PAQUET = 40;
  // l'expéditeur affiché sur le téléphone du client, dans la maquette (en vrai : la variable SMS_EXPEDITEUR du serveur)
  const SMS_EXPEDITEUR = 'Bougnat';
  function journaliser(lignes) {
    const j = lire(K.journal, []);
    lignes.forEach((l) => j.push(l));
    ecrire(K.journal, j.slice(-300));
  }
  const sms = {
    reel: !!SMS_ENVOI,
    campagnes() { return ok(lire(K.camp, []).slice().sort((a, b) => (a.quand || '').localeCompare(b.quand || ''))); },
    programmer(c) {
      const l = lire(K.camp, []);
      const camp = Object.assign({ repete: 'non' }, copie(c), { id: 'S-' + alea(5), cree: maintenant(), statut: 'programmee', envois: [] });
      l.push(camp);
      ecrire(K.camp, l);
      return ok(camp);
    },
    annuler(id) { return changer(K.camp, id, (o) => { if (o.statut !== 'programmee') return new Error('déjà partie'); o.statut = 'annulee'; }); },
    // une campagne vient de partir : envoyée, ou reprogrammée la semaine suivante
    partie(id, nb) {
      return changer(K.camp, id, (o) => {
        o.envois.push({ d: maintenant(), nb });
        if (o.repete === 'semaine') { const q = new Date(o.quand); do q.setDate(q.getDate() + 7); while (q.getTime() <= Date.now()); o.quand = q.toISOString(); } else o.statut = 'envoyee';
      });
    },
    // ne rejette jamais : un SMS qui ne part pas ne doit pas bloquer une commande ou une réservation.
    // → { envoyes, refuses, erreur? (la raison quand tout l'envoi est refusé), resultats }
    async envoyer(messages, type) {
      type = type || 'offre';
      const d = maintenant();
      if (!SMS_ENVOI) {
        journaliser(messages.map((m) => ({ d, tel: telNorm(m.tel), texte: m.texte, type, ok: true })));
        return { envoyes: messages.length, refuses: 0, resultats: messages.map((m) => ({ tel: telNorm(m.tel), ok: true })) };
      }
      const resultats = [];
      let erreur = null;
      for (let i = 0; i < messages.length; i += SMS_PAQUET) {
        const paquet = messages.slice(i, i + SMS_PAQUET);
        let r = null;
        try {
          const rep = await fetch(SMS_ENVOI, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, messages: paquet }) });
          r = await rep.json().catch(() => null);
          if (!rep.ok || !r || !Array.isArray(r.resultats)) { erreur = (r && r.message) || `le serveur a répondu ${rep.status}`; r = null; }
        } catch (e) { erreur = 'pas de réseau'; }
        if (r) resultats.push(...r.resultats);
        else { paquet.forEach((m) => resultats.push({ tel: telNorm(m.tel), ok: false, erreur })); }
      }
      journaliser(messages.map((m, i) => Object.assign({ d, tel: telNorm(m.tel), texte: m.texte, type, ok: !!resultats[i].ok }, resultats[i].ok ? {} : { erreur: resultats[i].erreur })));
      const envoyes = resultats.filter((x) => x.ok).length;
      return Object.assign({ envoyes, refuses: resultats.length - envoyes, resultats }, erreur ? { erreur } : {});
    },
    // le nom qui s'affiche comme expéditeur (PROD : GET /api/sms le donne, réglé côté serveur)
    expediteur() {
      if (!SMS_ENVOI) return ok(SMS_EXPEDITEUR);
      return fetch(SMS_ENVOI, { credentials: 'same-origin' }).then((r) => r.json()).then((r) => r.expediteur || SMS_EXPEDITEUR, () => SMS_EXPEDITEUR);
    },
    journal() { return ok(lire(K.journal, []).slice().reverse()); },
    onChange(fn) { ecoute([K.camp, K.journal], fn); },
  };

  BB.restoApi = { commandes, resas, carte, reglages, sms, stats, clients, equipe, telNorm, jourDe, aujourdhui };
})();
