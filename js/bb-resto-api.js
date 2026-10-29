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
  const K = { cmd: 'commandes', resa: 'resas', carte: 'carte-reglages', regl: 'reglages', camp: 'sms-campagnes', journal: 'sms-journal' };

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
  const carte = {
    // les réglages de tous les plats
    reglages() { return ok(lire(K.carte, {})); },
    origine(id) { return copie(ORIG.prix[id] || null); },
    tous() { return [...ORIG.burgers, ...ORIG.autres]; },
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
      });
      const garde = (it) => !(R[it.id] && R[it.id].cache);
      if (BB.BURGER_LIST) { BB.BURGER_LIST.length = 0; ORIG.burgers.filter(garde).forEach((it) => BB.BURGER_LIST.push(it)); }
      if (BB.MENU_OTHER) { BB.MENU_OTHER.length = 0; ORIG.autres.filter(garde).forEach((it) => BB.MENU_OTHER.push(it)); }
    },
    onChange(fn) { ecoute([K.carte], fn); },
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
     pause : jusqu'à quand les commandes en ligne sont suspendues (ISO), ou 'service' (jusqu'à la reprise manuelle) */
  const reglages = {
    get() { return ok(lire(K.regl, {})); },
    regler(r) { const v = Object.assign(lire(K.regl, {}), r); Object.keys(v).forEach((k) => v[k] == null && delete v[k]); ecrire(K.regl, v); return ok(v); },
    // les commandes en ligne sont-elles en pause ? → null, ou { jusqua: Date | null }
    pause() {
      const p = lire(K.regl, {}).pause;
      if (!p) return null;
      if (p === 'service') return { jusqua: null };
      const d = new Date(p);
      return d.getTime() > Date.now() ? { jusqua: d } : null;
    },
    onChange(fn) { ecoute([K.regl], fn); },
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
  const SMS_EXPEDITEUR = 'BougnatBurg';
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

  BB.restoApi = { commandes, resas, carte, reglages, sms, telNorm, jourDe, aujourdhui };
})();
