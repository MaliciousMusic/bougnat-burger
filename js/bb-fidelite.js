/* ==========================================================================
   Bougnat Burger — la carte de fidélité : la chaîne des Puys du nord au sud, de la Louchadière au puy de Dôme,
   cinq puys à cadeau, et le petit bougnat (celui du film) qui marche de puy en puy au fil des points.
   · Un point par personne et par venue : au comptoir, François scanne le QR code du client et saisit
     le nombre de personnes (le comptoir, dépôt privé bougnat-comptoir) ; ici, des boutons « maquette » le simulent aussi.
   · Inscription : prénom, nom, téléphone. Les cartes passent par BB.fidApi (bb-fid-api.js) : gardées dans le
     navigateur pour la maquette, au restaurant en production ; le comptoir (dépôt privé bougnat-comptoir) y ajoute les points.
   · Paliers et cadeaux : BB.FIDELITE (bb-data.js).
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const $ = (s, r = document) => r.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = (n) => Math.round(n * 10) / 10;
  const svgEl = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const VERSION = ((document.currentScript && /\?v=[^&"]+/.exec(document.currentScript.src)) || [''])[0]; // (la peinture suit l'estampille)
  const F = () => BB.FIDELITE;
  const MAX = () => BB.fidMax();
  const seuil = (k) => F().paliers[k].seuil; // les points du k-ième cadeau (1, 3, 6, 9, 12)
  const api = BB.fidApi;
  let carte = null; // { id, prenom, nom, tel, cree, points, remis, passages: [{ d, n }] } (bb-fid-api.js)
  // jusqu'où le bougnat a déjà marché sur ce téléphone : il repart de là à la prochaine ouverture
  const vu = () => (carte ? Math.min(BB.store.get('fid-vu:' + carte.id, 0), carte.points) : 0);
  const marquerVu = () => { if (carte) BB.store.set('fid-vu:' + carte.id, carte.points); rendreEtat(); };

  /* ---------- la chaîne des Puys, du nord au sud : de la Louchadière au puy de Dôme ----------
     Les cinq puys à cadeau, peints comme l'ouverture (assets/img/puys/chaine.svg, tools/puys/fidelite.py) :
     la Louchadière égueulée, le dôme de Chopine, le grand cône boisé de Côme, Pariou et son cratère, le puy de Dôme
     (profil relevé sur photo) ; relief exagéré (×3 environ), comme sur les tables d'orientation, et espacés à peu
     près comme leurs points. Le bougnat marche sur leur crête (CRETE, la ligne même de la peinture).
     La bande est plus large que l'écran : on la fait glisser, et elle suit le bougnat quand il marche. */
  // CHAINE:START (généré par tools/puys/fidelite.py : la crête peinte dans assets/img/puys/chaine.svg)
  const W = 1130, H = 212, SOL = 194, X0 = 36;
  const CRETE = '0,182.6 8,181.8 15,181.4 22,181.2 29,181.3 32,180.2 36,178.3 42,174.9 49,170.2 55,165.5 62,159.5 67,154.8 73,148.8 80,141.3 92,127.7 95,124.7 97,123.2 99,122 103,120.2 105,118.6 108,119.7 110,119.7 113,119 122,115.9 125,115.1 127,114.9 132,115.2 134,114.8 135,114.9 137,117 142,121.1 144,122.9 163,144.6 170,151.9 177,158.6 184,164.7 190,169.4 196,173.6 202,177.3 206,179.3 210,181 222,180.3 232,180.2 243,180.8 255,182.1 257,180.1 260,176.7 265,170 270,162.5 283,142.3 287,136.4 291,131 294,127.2 304,115.7 306,114 307,113.6 308,113.6 309,113.7 311,114.7 318,119.3 322,122.9 326,127.2 330,132.3 335,139.3 351,164.1 357,172.8 361,177.9 365,182.1 368,184.5 370,185.6 371,185.9 372,190.1 383,190.4 393,190.1 404,189.2 422,187.1 423,185 427,183.9 432,181.7 437,178.8 442,175.6 451,168.7 460,160.8 470,151 480,140.2 489,129.8 504,111.5 507,108.4 513,103.4 516,100.1 517,99.6 519,99.1 523,97.4 525,96.9 527,96.7 532,97.4 534,97.3 536,96.8 540,95.3 543,94.8 546,95.1 551,96.9 557,98 561,99.2 563,99.6 564,100.1 567,103.4 573,108.4 576,111.5 590,128.6 598,138 607,147.9 616,157 625,165.3 633,171.9 641,177.6 648,181.7 661,181.1 680,181.1 683,180 686,178.7 689,177.1 693,174.6 698,171 704,166.1 709,161.6 715,155.6 721,149 727,142 743,121.5 745,119.4 750,114.8 752,112.3 753,112.2 754,112.8 756,113.2 761,113.1 768,113.7 775,113.1 780,113.2 782,112.8 783,112.2 784,112.3 786,114.8 791,119.4 793,121.5 805,137 811,144.4 819,153.4 826,160.6 834,167.8 841,173.2 845,175.9 849,178.2 852,179.6 853,179.5 873,166 884,158.9 902,148 920,137.8 933,128.9 943,121.4 953,113.2 962,104.9 976,91.5 981,87 988,81.5 995,76.6 1001,73.1 1005,71.3 1009,69.8 1013,68.6 1017,67.7 1022,66.9 1026,66.5 1030,66.5 1034,66.9 1038,67.5 1042,68.5 1045,69.5 1049,71.3 1053,73.5 1056,75.6 1064,81.8 1074,90.5 1084,100.1 1101,117 1112,127.5 1123,137.5 1130,143.0';
  const PUYS = [{"nom": "Puy de la Louchadière", "alt": 1200, "x": 134.6, "y": 114.5, "palier": 0}, {"nom": "Puy Chopine", "alt": 1181, "x": 307.8, "y": 113.5, "palier": 1}, {"nom": "Puy de Côme", "alt": 1253, "x": 543.4, "y": 94.8, "palier": 2}, {"nom": "Puy de Pariou", "alt": 1209, "x": 752.4, "y": 111.8, "palier": 3}, {"nom": "Puy de Dôme", "alt": 1465, "x": 1015.0, "y": 48.7, "palier": 4}];
  // CHAINE:END
  const CX = [], CY = [];
  CRETE.split(' ').forEach((c) => { const [x, y] = c.split(','); CX.push(+x); CY.push(+y); });
  function relief(x) { // la ligne de crête en x (y du dessin), interpolée
    if (x <= CX[0]) return CY[0];
    let i = 1;
    while (i < CX.length - 1 && CX[i] < x) i++;
    const t = Math.min(1, (x - CX[i - 1]) / (CX[i] - CX[i - 1] || 1));
    return CY[i - 1] + (CY[i] - CY[i - 1]) * t;
  }
  const CADEAUX = PUYS.slice().sort((a, b) => a.palier - b.palier);
  const sommet = (p) => ({ x: p.x, y: p.y });
  // la position du bougnat pour un nombre de points : d'un puy à cadeau au suivant, posé sur la crête
  function position(pts) {
    const p = Math.max(0, Math.min(MAX(), pts));
    const k = Math.min(CADEAUX.length - 1, BB.fidAtteints(p));
    const xa = k === 0 ? X0 : CADEAUX[k - 1].x, xb = CADEAUX[k].x;
    const pa = k === 0 ? 0 : seuil(k - 1), pb = seuil(k);
    const x = p >= MAX() ? CADEAUX[CADEAUX.length - 1].x : xa + (xb - xa) * ((p - pa) / (pb - pa));
    return { x, y: relief(x) };
  }
  const crete = (xa, xb, pas = 2) => {
    let d = '';
    for (let x = xa; x <= xb + 0.01; x += pas) d += (d ? 'L' : 'M') + f1(x) + ' ' + f1(relief(Math.min(x, xb)));
    return d;
  };
  const altTxt = (m) => new Intl.NumberFormat('fr-FR').format(m).replace(/\s/g, ' ') + ' m';

  /* ---------- le dessin de la carte ---------- */
  const S = {}; // éléments vivants
  function dessiner() {
    const fig = $('#fid-carte');
    if (!fig) return;
    fig.innerHTML = '';
    const piste = document.createElement('div');
    piste.className = 'fid-piste';
    fig.appendChild(piste);
    S.piste = piste;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fid-svg', 'aria-hidden': 'true' }, piste);
    svg.style.aspectRatio = `${W} / ${H}`;
    S.svg = svg;
    const g = svgEl('g', {}, svg);
    // le paysage (la peinture, les étoiles, l'antenne) : un groupe à part, que l'impression risographique encre
    // (js/film/bb-riso.js, voir imprimer()) ; il ne bouge jamais, son filtre ne se calcule qu'une fois
    S.paysage = svgEl('g', {}, g);
    // la peinture : posée quand on ouvre l'onglet (voirChaine), pas au démarrage
    S.peinture = svgEl('image', { width: W, height: H, preserveAspectRatio: 'none' }, S.paysage);
    // quelques étoiles au plus haut du ciel ; le puy de Dôme : son antenne et son feu
    const r = BB.rng ? BB.rng(7) : Math.random;
    for (let i = 0; i < 60; i++) svgEl('circle', { cx: f1(r() * W * 0.8), cy: f1(r() * 34), r: f1(0.35 + r() * 0.6), fill: '#FFF6D8', opacity: f1(0.2 + r() * 0.45) }, S.paysage);
    const dome = CADEAUX[CADEAUX.length - 1], ds = sommet(dome);
    svgEl('rect', { x: dome.x - 1.1, y: f1(ds.y - 24), width: 2.2, height: 24.8, fill: '#F5EAD4' }, S.paysage);
    svgEl('rect', { x: dome.x - 1.1, y: f1(ds.y - 18), width: 2.2, height: 3, fill: '#E5673A' }, S.paysage);
    svgEl('rect', { x: dome.x - 1.1, y: f1(ds.y - 10), width: 2.2, height: 3, fill: '#E5673A' }, S.paysage);
    S.feu = svgEl('circle', { cx: dome.x, cy: f1(ds.y - 25.5), r: 1.5, fill: '#E5673A', class: 'fid-feu' }, g);
    // le sentier : tout le chemin en pointillés crème, la part déjà faite en pomme
    const fin = CADEAUX[CADEAUX.length - 1].x;
    svgEl('path', { d: crete(X0, fin), fill: 'none', stroke: '#F5EAD4', 'stroke-width': 1.2, 'stroke-dasharray': '1.5 3.5', 'stroke-linecap': 'round', opacity: 0.6 }, g);
    S.fait = svgEl('path', { d: '', fill: 'none', stroke: '#C8E3A0', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    // le départ : un panneau
    svgEl('path', { d: `M${X0} ${f1(relief(X0))}V${f1(relief(X0) - 14)}`, stroke: '#D8C6A8', 'stroke-width': 1.4 }, g);
    svgEl('path', { d: `M${X0} ${f1(relief(X0) - 14)}h12l3 3-3 3h-12z`, fill: '#D8C6A8' }, g);
    // les noms, comme sur une table d'orientation : en haut du ciel, sur deux rangs, reliés au sommet par de fins tirets
    const noms = svgEl('g', { class: 'fid-noms' }, g);
    S.cadeaux = [];
    PUYS.forEach((p, i) => {
      const s = sommet(p);
      const cadeau = p.palier != null;
      const yNom = 14;
      const xc = p.x;
      const bas = cadeau ? s.y - 26 : s.y - 4;
      svgEl('path', { d: `M${xc} ${yNom + 11}V${f1(bas)}`, class: 'fid-trait' }, noms);
      const t = svgEl('text', { x: xc, y: yNom, 'text-anchor': 'middle', class: 'fid-nom' + (cadeau ? ' cadeau' : '') }, noms);
      t.textContent = p.nom;
      const t2 = svgEl('text', { x: xc, y: yNom + 8.6, 'text-anchor': 'middle', class: 'fid-alt' }, noms);
      t2.textContent = altTxt(p.alt) + (cadeau ? ` · ${seuil(p.palier)} pt${seuil(p.palier) > 1 ? 's' : ''}` : '');
      if (!cadeau) return;
      // le cadeau, au sommet
      const c = svgEl('g', { class: 'fid-cadeau', transform: `translate(${xc} ${f1(s.y - 13)})` }, g);
      svgEl('circle', { r: 11.5, class: 'fid-halo' }, c);
      const boite = svgEl('g', { class: 'fid-boite' }, c);
      svgEl('use', { href: '#i-cadeau-net', x: -9, y: -9.5, width: 18, height: 18 }, boite);
      S.cadeaux[p.palier] = c;
    });
    // le bougnat
    S.perso = svgEl('g', { class: 'fid-perso' }, g);
    monterBougnat(S.perso);
    imprimer();
    // « faites glisser » : l'indice, jusqu'au premier glissé
    if (!BB.store.get('fid-glisse', false)) {
      const h = document.createElement('span');
      h.className = 'fid-glisser';
      h.setAttribute('aria-hidden', 'true');
      h.innerHTML = `<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18"/></svg>${esc(BB.t('fidGlisser'))}`;
      fig.appendChild(h);
      S.indice = h;
    }
    suivreGestes();
  }

  /* ---------- l'impression risographique, comme le film (js/film/bb-riso.js, chargé avec le film) ----------
     Le paysage est encré une fois (trame normale) ; le bougnat a son propre filtre, trame fine, qui garde sa
     silhouette et dont le repérage saute à chaque pas (tirage). Les noms, le sentier et les cadeaux restent nets. */
  let tirages = 0, dernierTirage = 0;
  function imprimer() {
    if (!BB.Riso || !S.svg || S.imprime) return;
    S.imprime = true;
    const defs = svgEl('defs', {}, S.svg);
    defs.appendChild(BB.Riso.filtreEl('bb-riso-fid', { maille: 'fin', gain: 1.1, clair: 0.88 })); // trame fine : la bande est petite
    defs.appendChild(BB.Riso.filtreEl('bb-riso-fid-b', { maille: 'fin', alpha: true, durete: 8 }));
    S.risoDefs = defs;
    S.paysage.setAttribute('filter', 'url(#bb-riso-fid)');
    if (B.mid) B.mid.setAttribute('filter', 'url(#bb-riso-fid-b)');
  }
  // un nouveau tirage du bougnat (au plus 12 par seconde, seulement quand il bouge)
  function retirer(now) {
    if (!S.risoDefs || now - dernierTirage < 83) return;
    dernierTirage = now;
    BB.Riso.tirage(S.risoDefs.lastElementChild, ++tirages, 0.6);
  }

  /* ---------- la bande qu'on fait glisser ; elle suit le bougnat quand il marche ---------- */
  let suivi = true;
  const echelle = () => (S.piste ? S.piste.clientHeight / H : 1);
  function cadrer(x, doux) {
    const pi = S.piste;
    if (!pi || !pi.clientWidth) return;
    const cible = Math.max(0, x * echelle() - pi.clientWidth * 0.42);
    if (doux && !BB.reduced) pi.scrollTo({ left: cible, behavior: 'smooth' }); else pi.scrollLeft = cible;
  }
  function suivreGestes() {
    const pi = S.piste;
    // la main de l'utilisateur reprend la main : on ne recadre plus jusqu'à la prochaine marche
    const lache = () => {
      suivi = false;
      if (S.indice) { S.indice.classList.add('parti'); BB.store.set('fid-glisse', true); setTimeout(() => S.indice && S.indice.remove(), 600); S.indice = null; }
    };
    ['touchstart', 'wheel'].forEach((ev) => pi.addEventListener(ev, lache, { passive: true }));
    // à la souris (ordinateur) : on attrape la bande et on la fait glisser
    let x0 = null, s0 = 0;
    pi.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      lache();
      x0 = e.clientX; s0 = pi.scrollLeft;
      pi.classList.add('tenu');
      pi.setPointerCapture(e.pointerId);
    });
    pi.addEventListener('pointermove', (e) => { if (x0 != null) pi.scrollLeft = s0 - (e.clientX - x0); });
    const fin = () => { x0 = null; pi.classList.remove('tenu'); };
    pi.addEventListener('pointerup', fin);
    pi.addEventListener('pointercancel', fin);
  }

  /* ---------- le bougnat : celui du film (bb-bougnat-dessin.js), de profil, qui marche ---------- */
  const B = { pts: 0, phase: 0, marche: 0, P: null, mid: null, mesure: false, salut: false };
  const HAUTEUR = 32; // en unités du dessin de la carte
  function monterBougnat(host) {
    B.P = null;
    const D = BB.BougnatDessin;
    B.mid = svgEl('g', S.imprime ? { filter: 'url(#bb-riso-fid-b)' } : {}, host);
    if (D && D.makeProfil) {
      try {
        const rot = svgEl('g', { transform: 'rotate(-90)' }, B.mid);
        B.P = D.makeProfil(rot);
        D.poseProfil(B.P, D.POSES.debout, 0, false);
        B.mesure = false;
        return;
      } catch (e) { console.warn('Bougnat indisponible', e); B.mid.innerHTML = ''; B.P = null; }
    }
    // repli : sa casquette et sa silhouette, en aplats
    B.mid.innerHTML = '<g transform="translate(-9 -40)"><path d="M3 14c0-6 3-10 7-10s7 4 7 10l-1 26H4z" fill="#3B527A"/><circle cx="10" cy="7" r="5" fill="#EEA785"/><path d="M4 5c1-4 10-5 13-1l3 1-3 1H4z" fill="#454C53"/><path d="M5 40h4V28H5zM11 40h4V28h-4z" fill="#484A50"/></g>';
    B.mesure = true;
  }
  // une fois la vue affichée : on mesure le dessin pour poser ses pieds sur la crête
  function mesurer() {
    if (B.mesure || !B.P || !B.mid) return;
    let b;
    try { b = B.mid.getBBox(); } catch (e) { return; }
    if (!b || !b.height) return;
    const s = HAUTEUR / b.height;
    B.mid.setAttribute('transform', `scale(${f1(s * 1000) / 1000}) translate(${f1(-(b.x + b.width * 0.5))} ${f1(-(b.y + b.height))})`);
    B.mesure = true;
  }
  function pose(t) {
    const D = BB.BougnatDessin;
    if (!B.P || !D) return;
    if (B.marche > 0) {
      const s = Math.sin(B.phase), c = Math.cos(B.phase);
      D.poseProfil(B.P, {
        bp: [178 + 26 * s, -18], bl: [178 - 26 * s, -18],
        jp: [178 - 26 * s, 6 + 40 * Math.max(0, c)], jl: [178 + 26 * s, 6 + 40 * Math.max(0, -c)],
        tete: 92, bouche: 0.15, yeux: 1, mp: 0.45, ml: 0.45, vent: 0,
      }, t, false);
    } else if (B.salut) { // pas encore de carte : il fait signe
      const o = Math.sin(t * 6) * 18;
      D.poseProfil(B.P, Object.assign({}, D.POSES.salut, { bp: [49 + o * 0.4, -41 + o], tete: 84, bouche: 0.45 }), t, false);
    } else D.poseProfil(B.P, D.POSES.debout, t, false);
  }
  function placer(pts, dy = 0) {
    if (!S.perso) return; // (la bande n'est dessinée qu'à la première ouverture de l'onglet)
    const p = position(pts);
    S.perso.setAttribute('transform', `translate(${f1(p.x)} ${f1(p.y + dy)})`);
    if (suivi) cadrer(p.x);
    S.fait.setAttribute('d', pts > 0 ? crete(X0, p.x, 1.5) : '');
    const atteints = BB.fidAtteints(pts);
    S.cadeaux.forEach((c, i) => {
      c.classList.toggle('gagne', i < atteints);
      c.classList.toggle('prochain', carte && i === atteints);
    });
  }

  // l'animation : la marche d'un nombre de points à un autre, puis le repos (clignements, signe de la main)
  let raf = 0, tPrec = 0, cible = 0, quandFini = null, dernierRepos = 0;
  function boucle(now) {
    raf = 0;
    if (!actif()) return;
    const dt = Math.min(0.12, (now - (tPrec || now)) / 1000);
    tPrec = now;
    const t = now / 1000;
    mesurer();
    if (B.pts !== cible) {
      const v = Math.max(3, Math.abs(cible - B.pts) * 1.1, 0) * (BB.reduced ? 100 : 1); // points par seconde
      const avant = B.pts;
      B.pts = cible > B.pts ? Math.min(cible, B.pts + v * dt) : Math.max(cible, B.pts - v * dt);
      B.marche = 1;
      B.phase += dt * Math.PI * 2 * 1.7;
      // un palier franchi : le cadeau saute, coup de tampon
      const kA = BB.fidAtteints(avant), kB = BB.fidAtteints(B.pts);
      if (kB > kA && kB <= F().paliers.length) palier(kB - 1);
      placer(B.pts, -Math.abs(Math.sin(B.phase)) * 1.2);
      // le compteur suit le bougnat
      const cpt = $('#fid-etat .fid-points b');
      if (cpt && cible > avant) cpt.textContent = BB.fmtNum(Math.floor(B.pts), 0);
      pose(t % 31);
      retirer(now);
      if (B.pts === cible) { B.marche = 0; placer(B.pts); pose(t % 31); if (quandFini) { const q = quandFini; quandFini = null; q(); } }
      raf = requestAnimationFrame(boucle);
      return;
    }
    // au repos : une image tous les 1/12 s suffit (clignements, la main qui salue)
    if (now - dernierRepos > 80) { dernierRepos = now; pose(t % 31); }
    raf = requestAnimationFrame(boucle);
  }
  const actif = () => {
    const v = document.getElementById('fidelite');
    return !!(v && v.classList.contains('is-active') && !document.hidden);
  };
  function relancer() { if (!raf && actif()) { tPrec = 0; raf = requestAnimationFrame(boucle); } }
  function allerA(pts, fini) {
    cible = Math.max(0, Math.min(MAX(), pts));
    suivi = true;
    quandFini = fini || null;
    relancer();
  }
  function palier(i) {
    const c = S.cadeaux && S.cadeaux[i];
    if (c) { c.classList.remove('saute'); void c.getBoundingClientRect(); c.classList.add('saute'); }
    BB.sfx && BB.sfx.play('cadeau');
    BB.vibrate && BB.vibrate(20);
    const pal = F().paliers[i];
    if (pal && BB.toast) BB.toast(BB.t('fidCadeau', { c: BB.tr(pal.cadeau) }));
  }

  /* ---------- le texte, le QR code, les paliers, les passages ---------- */
  const minuscule = (s) => (BB.lang === 'zh' ? s : s.charAt(0).toLowerCase() + s.slice(1)); // (le nom du cadeau, en milieu de phrase)
  const ptsTxt = (n) => BB.t(n === 1 ? 'fidPt1' : n === 0 ? 'fidPt0' : 'fidPts', { n: BB.fmtNum(n, 0) });
  function rendreEtat() {
    const e = $('#fid-etat');
    if (!e) return;
    if (!carte) { e.innerHTML = `<p class="fid-invite-txt">${esc(BB.t('fidInvite'))}</p>`; return; }
    const pts = carte.points;
    const k = BB.fidAtteints(pts);
    const pal = F().paliers[k];
    const aRetirer = Math.min(k, F().paliers.length) - (carte.remis || 0);
    let suite;
    if (pts >= MAX()) suite = BB.t('fidDone');
    else suite = BB.t('fidNext', { n: ptsTxt(seuil(k) - pts), c: minuscule(BB.tr(pal.cadeau)), p: pal.puy });
    e.innerHTML = `<p class="fid-points"><b>${esc(BB.fmtNum(pts, 0))}</b><span>${esc(BB.t(pts === 1 || (pts === 0 && BB.lang === 'fr') ? 'fidMotPt1' : 'fidMotPts'))}</span></p>
      <p class="fid-suite">${esc(suite)}</p>
      ${aRetirer > 0 ? `<p class="fid-retirer"><svg aria-hidden="true"><use href="#i-cadeau"/></svg>${esc(BB.t(aRetirer > 1 ? 'fidRetirerN' : 'fidRetirer', { n: aRetirer }))}</p>` : ''}`;
  }
  function lienQR(id) {
    // le QR code mène au comptoir (dépôt privé, BB.INFO.comptoir), qui ouvre la carte de ce client :
    // le téléphone du comptoir le lit avec l'appareil photo, sans appli
    let base = BB.INFO.comptoir;
    if (!base) {
      const can = document.querySelector('link[rel="canonical"]');
      base = ((can && can.href) || location.origin + location.pathname.replace(/[^/]*$/, '')).replace(/\/?$/, '/') + 'comptoir/';
    }
    return base.replace(/\/?$/, '/') + '?carte=' + encodeURIComponent(id);
  }
  function rendreTicket() {
    const t = $('#fid-ticket');
    if (!t) return;
    t.hidden = !carte;
    if (!carte) return;
    const qr = $('#fid-qr');
    if (qr.dataset.id !== carte.id) {
      try { qr.innerHTML = BB.qrSVG(lienQR(carte.id), { sombre: '#1A130F' }); } catch (e) { qr.textContent = carte.id; }
      qr.dataset.id = carte.id;
    }
    $('#fid-qui-nom').textContent = `${carte.prenom} ${carte.nom}`;
    $('#fid-qui-num').textContent = BB.t('fidNum', { id: carte.id });
  }
  function rendrePaliers() {
    const ol = $('#fid-paliers');
    if (!ol) return;
    const pts = carte ? carte.points : 0;
    ol.innerHTML = F().paliers.map((p, i) => {
      const seuil = p.seuil;
      const gagne = carte && pts >= seuil;
      const prochain = carte && !gagne && (i === 0 || pts >= F().paliers[i - 1].seuil);
      const etat = gagne && i < (carte.remis || 0) ? `<em class="ok">${esc(BB.t('fidRemis'))}</em>` : gagne ? `<em class="ok">${esc(BB.t('fidGagne'))}</em>` : prochain ? `<em>${esc(BB.t('fidReste', { n: ptsTxt(seuil - pts) }))}</em>` : '';
      return `<li class="${gagne ? 'gagne' : prochain ? 'prochain' : ''}">
        <span class="fid-pal-ic"><svg aria-hidden="true"><use href="#i-cadeau"/></svg></span>
        <span class="fid-pal-txt"><small>${esc(BB.t('fidPalier', { n: ptsTxt(seuil), p: p.puy }))}</small><b>${esc(BB.tr(p.cadeau))}</b>${etat}</span>
      </li>`;
    }).join('');
  }
  function rendrePassages() {
    const ul = $('#fid-passages');
    if (!ul || !carte) return;
    const l = (carte.passages || []).slice().reverse();
    ul.innerHTML = l.length ? l.map((p) => {
      const d = new Date(p.d);
      return `<li><span>${esc(BB.fmtJour ? BB.fmtJour(d, true) : d.toLocaleDateString())}</span><b>${esc(BB.t(p.n > 1 ? 'fidPassageN' : 'fidPassage1', { n: p.n }))}</b></li>`;
    }).join('') : `<li class="vide">${esc(BB.t('fidVide'))}</li>`;
  }
  function rendre() {
    $('#fid-invite').hidden = !!carte;
    $('#fid-membre').hidden = !carte;
    rendreEtat();
    rendreTicket();
    rendrePaliers();
    rendrePassages();
    const sms = $('#fid-sms-m');
    if (sms && carte) sms.checked = !!carte.sms;
    B.salut = !carte;
  }

  /* ---------- l'inscription ---------- */
  const telNorm = (v) => BB.fidApi.telNorm(v);
  function initForm() {
    const form = $('#fid-form');
    if (!form) return;
    form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const prenom = $('#fid-prenom'), nom = $('#fid-nom'), tel = $('#fid-tel'), ok = $('#fid-accord');
      let bad = '';
      if (!prenom.value.trim()) { prenom.setAttribute('aria-invalid', 'true'); bad = bad || BB.t('fidNeedPrenom'); }
      if (!nom.value.trim()) { nom.setAttribute('aria-invalid', 'true'); bad = bad || BB.t('fidNeedNom'); }
      if (telNorm(tel.value).length < 10) { tel.setAttribute('aria-invalid', 'true'); bad = bad || BB.t('needPhone'); }
      if (!ok.checked) { ok.setAttribute('aria-invalid', 'true'); bad = bad || BB.t('fidNeedAccord'); }
      if (bad) { BB.sfx && BB.sfx.play('nope'); BB.toast && BB.toast(bad); return; }
      // les offres par SMS : une case à part, facultative, jamais cochée d'office
      const sms = $('#fid-sms');
      api.creer({ prenom: prenom.value, nom: nom.value, tel: tel.value, sms: !!(sms && sms.checked) }).then((c) => {
        carte = c;
        marquerVu();
        form.reset();
        BB.sfx && BB.sfx.play('stamp');
        BB.toast && BB.toast(BB.t('fidBienvenue', { n: carte.prenom }));
        rendre();
        const sc = $('#fidelite .view-scroll');
        if (sc) sc.scrollTo({ top: 0, behavior: BB.reduced ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- des points arrivent : le bougnat se met en marche ----------
     Ils viennent du comptoir (comptoir/, un autre onglet dans la maquette) ou des boutons « maquette ». */
  function arrivee(c, son) {
    carte = c;
    if (son) BB.sfx && BB.sfx.play('add');
    rendrePassages();
    rendrePaliers();
    rendreTicket();
    if (!actif()) { rendreEtat(); return; } // (il marchera à la prochaine ouverture de l'onglet)
    const sc = $('#fidelite .view-scroll');
    const haut = sc && sc.scrollTop > 40;
    if (haut) sc.scrollTo({ top: 0, behavior: BB.reduced ? 'auto' : 'smooth' });
    setTimeout(() => allerA(carte.points, marquerVu), haut ? 450 : 60);
  }
  // des points arrivés quand la carte n'était pas à l'écran : il marche dès qu'on la regarde
  function rattraper() {
    if (!actif() || !carte || cible === carte.points) return;
    setTimeout(() => { if (carte && actif()) allerA(carte.points, marquerVu); }, 500);
  }
  // MAQUETTE : simuler un passage au comptoir
  function passage(n) {
    if (!carte || !(n > 0)) return;
    api.crediter(carte.id, n).then((c) => arrivee(c, true), () => BB.toast && BB.toast(BB.t('fidDone')));
  }
  function initMembre() {
    const demo = $('#fid-demo');
    if (demo) demo.addEventListener('click', (e) => { const b = e.target.closest('[data-scan]'); if (b) passage(Number(b.dataset.scan)); });
    // les offres par SMS : oui ou non, à tout moment (le comptoir n'écrit qu'à ceux qui ont dit oui)
    const sms = $('#fid-sms-m');
    if (sms) sms.addEventListener('change', () => {
      if (!carte) return;
      api.reglerSms(carte.id, sms.checked).then((c) => { carte = c; BB.toast && BB.toast(BB.t(c.sms ? 'fidSmsOui' : 'fidSmsNon')); });
    });
    // supprimer sa carte : deux touches (la seconde dans les 4 s)
    const q = $('#fid-quitter');
    if (q) q.addEventListener('click', () => {
      if (!q.classList.contains('confirme')) {
        q.classList.add('confirme');
        q._txt = q.innerHTML;
        q.textContent = BB.t('fidSupprConfirm');
        clearTimeout(q._t);
        q._t = setTimeout(() => { q.classList.remove('confirme'); q.innerHTML = q._txt; }, 4000);
        return;
      }
      clearTimeout(q._t);
      q.classList.remove('confirme');
      q.innerHTML = q._txt;
      api.supprimer(carte.id);
      carte = null;
      BB.toast && BB.toast(BB.t('fidSupprime'));
      B.pts = 0; cible = 0;
      rendre();
      placer(0);
      relancer();
    });
  }

  /* la bande se dessine à la première ouverture de l'onglet, pas au démarrage ; le bougnat vient du film
     (bb-bougnat-dessin.js, chargé à la demande par bb-app.js) : en attendant, sa silhouette de repli */
  function assurerDessin() {
    if (S.piste) return;
    dessiner();
    placer(B.pts);
    if ((!BB.BougnatDessin || !BB.Riso) && BB.chargerFilm) BB.chargerFilm().then(() => {
      imprimer(); // (l'encre arrive avec le film)
      if (!S.perso || B.P || !BB.BougnatDessin) return;
      S.perso.innerHTML = '';
      monterBougnat(S.perso);
      mesurer();
      placer(B.pts);
      pose(0);
    });
  }

  BB.fidelite = {
    init() {
      initForm();
      initMembre();
      rendre();
      placer(0);
      // la carte de ce téléphone ; le bougnat reprend là où on l'avait laissé, puis marche jusqu'aux points du jour
      api.moi().then((c) => {
        carte = c;
        rendre();
        B.pts = vu();
        cible = B.pts;
        placer(B.pts);
        rattraper();
      });
      // un passage validé au comptoir pendant que la carte est ouverte (maquette : le panneau dans un autre onglet)
      api.onChange(() => api.moi().then((c) => {
        if (!c) { if (carte) { carte = null; B.pts = 0; cible = 0; rendre(); placer(0); } return; }
        if (!carte || c.points !== carte.points) arrivee(c, true); else { carte = c; rendre(); }
      }));
      const voirChaine = () => { assurerDessin(); if (S.peinture && !S.peinture.getAttribute('href')) S.peinture.setAttribute('href', 'assets/img/puys/chaine.svg' + VERSION); };
      if (document.getElementById('fidelite') && document.getElementById('fidelite').classList.contains('is-active')) voirChaine();
      BB.on('view', (v) => {
        if (v !== 'fidelite') return;
        voirChaine();
        requestAnimationFrame(() => {
          mesurer();
          if (suivi) cadrer(position(B.pts).x);
          pose(0);
          relancer();
          rattraper();
        });
      });
      document.addEventListener('visibilitychange', () => { relancer(); rattraper(); });
      BB.on('lang', rendre);
    },
    // pour les essais : BB.fidelite.passage(4)
    passage,
  };
})();
