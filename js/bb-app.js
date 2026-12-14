/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — l'appli : ouverture, onglets (#accueil, #carte, #commander, #reserver, #fidelite ; « Nous » est en bas de l'accueil),
   feuilles qui montent, son, langue, film de l'accueil, QR sur ordinateur.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const $ = (s, r = document) => r.querySelector(s);
  const VIEWS = ['accueil', 'carte', 'commander', 'reserver', 'fidelite'];
  let current = null;
  let film = null;
  let filmAllowed = false;

  /* ---------- le film de l'accueil ----------
     Ses scripts (~300 Ko) ne bloquent pas l'affichage : ils se chargent pendant l'ouverture, dans l'ordre. */
  const VERSION = ((document.currentScript && /\?v=[^&"]+/.exec(document.currentScript.src)) || [''])[0];
  let filmCharge = null;
  function chargerFilm() {
    if (!filmCharge) {
      const script = (f) => new Promise((ok) => { const s = document.createElement('script'); s.src = 'js/' + f + '.js' + VERSION; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
      filmCharge = script('film/bb-bougnat-dessin').then(() => script('film/bb-histoire'));
    }
    return filmCharge;
  }
  BB.chargerFilm = chargerFilm; // (le bougnat de la carte de fidélité en a besoin aussi)
  function startFilm() {
    const host = $('#film');
    if (!host) return;
    if (!BB.Histoire && !film) { chargerFilm().then(syncFilm); return; }
    if (!film) {
      // le film : l'histoire du bougnat (js/film/bb-histoire.js, personnage dans bb-bougnat-dessin.js)
      if (BB.Histoire) {
        try {
          film = new BB.Histoire(host, {});
          host.classList.add('histoire');
        } catch (e) { console.warn('Histoire indisponible', e); film = null; }
      }
    }
    if (!film) { host.classList.add('no-film'); return; } // sinon le ciel peint du hublot (.film-fallback)
    film.start && film.start();
  }
  function stopFilm() {
    if (film && film.stop) film.stop();
  }
  // « Nous » est en bas de l'accueil : descendu jusque-là, le film se met en pause
  let filmVu = true;
  function syncFilm() { if (filmAllowed && current === 'accueil' && filmVu) startFilm(); else stopFilm(); }
  function suivreFilm() {
    const host = $('#film');
    if (!host || !('IntersectionObserver' in window)) return;
    new IntersectionObserver((es) => { const vu = es[0].isIntersecting; if (vu !== filmVu) { filmVu = vu; syncFilm(); } }).observe(host);
  }

  // sur l'accueil, tant que le film est sous la barre du haut, la barre est transparente
  function barreSurFilm() {
    const bar = $('.topbar'), sc = $('#accueil .view-scroll'), host = $('#film');
    if (!bar) return;
    bar.classList.toggle('is-clear', current === 'accueil' && !!sc && !!host && sc.scrollTop < host.offsetHeight - bar.offsetHeight - 40);
  }
  function suivreBarre() {
    const sc = $('#accueil .view-scroll');
    if (sc) sc.addEventListener('scroll', barreSurFilm, { passive: true });
    barreSurFilm();
    // la barre du haut se cache quand on descend, revient dès qu'on remonte (et toujours en haut de page,
    // menu des langues ouvert, ou fiche ouverte) ; sur ordinateur, les onglets qu'elle porte suivent
    const app = $('#app');
    if (!app) return;
    const cacher = (on) => app.classList.toggle('barre-cachee', on);
    document.querySelectorAll('.view-scroll').forEach((v) => {
      let avant = v.scrollTop;
      v.addEventListener('scroll', () => {
        const y = v.scrollTop, d = y - avant;
        if (Math.abs(d) < 6) return;
        avant = y;
        const ouvert = document.querySelector('.lang-choix.is-open, .sheet.is-open');
        cacher(d > 0 && y > 140 && !ouvert);
      }, { passive: true });
    });
    BB.on && BB.on('view', () => cacher(false));
  }

  /* ---------- onglets ---------- */
  function route(first) {
    let raw = '';
    try { raw = decodeURIComponent((location.hash || '#accueil').slice(1)); } catch (e) { /* adresse mal formée (%) : l'accueil */ }
    let view = VIEWS.includes(raw) ? raw : null;
    let target = null;
    if (!view) {
      target = raw ? document.getElementById(raw) : null;
      const v = target && target.closest('.view');
      view = v ? v.dataset.view : 'accueil';
    }
    show(view, first);
    if (target) setTimeout(() => {
      const sc = target.closest('.view-scroll');
      if (sc) sc.scrollTo({ top: target.offsetTop - 12 - ((document.querySelector('.topbar') || {}).offsetHeight || 0), behavior: BB.reduced ? 'auto' : 'smooth' });
    }, first ? 0 : 380);
  }

  // un onglet jamais ouvert n'est pas mis en page (CSS : .view sans .vue) ; à sa première ouverture, il naît
  // (son style de départ est lu, pour que le fondu d'entrée joue), puis reste mis en page
  function show(view, first) {
    if (view === current) return;
    if (!first) document.querySelectorAll('.sheet.is-open').forEach((s) => BB.closeSheet('#' + s.id, true));
    const iNew = VIEWS.indexOf(view), iOld = VIEWS.indexOf(current);
    document.querySelectorAll('.view').forEach((v) => {
      const i = VIEWS.indexOf(v.dataset.view);
      const on = v.dataset.view === view;
      if (on && !v.classList.contains('vue')) {
        v.classList.add('vue');
        v.classList.toggle('is-left', i < iOld); // (il arrive du côté où il est rangé)
        if (!first) void getComputedStyle(v).opacity;
      }
      v.classList.toggle('is-active', on);
      v.classList.toggle('is-left', !on && i < iNew);
      v.setAttribute('aria-hidden', String(!on));
      if ('inert' in v) v.inert = !on;
    });
    document.querySelectorAll('#tabbar .tab').forEach((t) => {
      const on = t.dataset.tab === view;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#1A130F'); // le charbon de la barre du haut, sur tous les onglets
    void first; void iOld;
    current = view;
    syncFilm();
    barreSurFilm();
    BB.emit && BB.emit('view', view);
  }

  // re-toucher l'onglet actif : retour en haut de la vue
  function initTabs() {
    document.querySelectorAll('#tabbar .tab').forEach((t) => {
      t.addEventListener('click', (e) => {
        if (t.dataset.tab === current) {
          e.preventDefault();
          const sc = $(`#${current} .view-scroll`);
          if (sc) sc.scrollTo({ top: 0, behavior: BB.reduced ? 'auto' : 'smooth' });
        }
      });
    });
  }

  /* ---------- le retour en arrière ----------
     Chaque onglet visité et chaque fiche ouverte sont une étape de l'historique : le geste du bord de l'écran (ou le
     bouton retour) ferme d'abord la fiche, puis revient à l'onglet précédent, et finit à l'accueil. L'appli installée
     sur iPhone n'a pas ce geste : on le refait, depuis le bord gauche ou droit de l'écran. */
  const appli = window.navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  let depth = 0, sautePop = false;
  const etat = () => (history.state && typeof history.state.bb === 'number' ? history.state : null);
  function initRetour() {
    // l'étape de départ ; l'appli installée ouverte ailleurs qu'à l'accueil y revient en un geste
    if (etat()) depth = etat().bb;
    else if (appli && current !== 'accueil') {
      const ici = location.href;
      history.replaceState({ bb: 0 }, '', location.pathname + location.search + '#accueil');
      history.pushState({ bb: 1 }, '', ici);
      depth = 1;
    } else history.replaceState({ bb: 0 }, '');
    window.addEventListener('hashchange', () => {
      // un lien vers un onglet : une étape de plus (un pas dans l'historique, lui, retrouve la sienne)
      if (!etat()) history.replaceState({ bb: ++depth }, '');
      else depth = etat().bb;
      route(false);
    });
    window.addEventListener('popstate', () => {
      const st = etat();
      if (!st) return; // (un lien vers un onglet : hashchange s'en occupe)
      const recul = st.bb < depth;
      depth = st.bb;
      if (sautePop) { sautePop = false; return; }
      const ouverte = document.querySelector('.sheet.is-open');
      if (ouverte && st.feuille !== '#' + ouverte.id) { BB.closeSheet('#' + ouverte.id, true); return; }
      // une fiche refermée entre-temps (on avait changé d'onglet par-dessus) : on passe son étape
      if (st.feuille && !ouverte && recul) history.back();
    });
    geste();
  }
  // revenir d'un pas : la fiche ouverte se ferme ; sinon l'onglet précédent ; au bout, l'accueil
  function retour() {
    const ouverte = document.querySelector('.sheet.is-open');
    BB.sfx && BB.sfx.play(ouverte ? 'close' : 'tab');
    if (depth > 0) history.back();
    else if (ouverte) BB.closeSheet('#' + ouverte.id);
    else if (current !== 'accueil') {
      history.replaceState({ bb: 0 }, '', location.pathname + location.search + '#accueil');
      route(false);
    }
  }
  // le geste du bord de l'écran, refait pour l'appli installée sur iPhone (?geste pour l'essayer ailleurs) :
  // on glisse depuis le bord, une flèche suit le doigt ; lâchée assez loin, on revient d'un pas
  function geste() {
    let essai = false;
    try { essai = new URLSearchParams(location.search).has('geste'); } catch (e) { /* */ }
    if (window.navigator.standalone !== true && !essai) return;
    const BORD = 24, SEUIL = 72;
    const cue = document.createElement('div');
    cue.className = 'retour-cue';
    cue.setAttribute('aria-hidden', 'true');
    cue.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
    document.body.appendChild(cue);
    let g = null;
    // (un carrousel qui touche le bord garde son défilement)
    const carrousel = (el) => {
      for (; el && el !== document.body; el = el.parentElement) {
        if (el.scrollWidth > el.clientWidth + 2) {
          const o = getComputedStyle(el).overflowX;
          if (o === 'auto' || o === 'scroll') return true;
        }
      }
      return false;
    };
    const poser = () => {
      const p = Math.min(1, g.dx / SEUIL);
      cue.classList.toggle('droite', g.cote < 0);
      cue.classList.toggle('pret', p >= 1);
      cue.style.opacity = String(Math.min(1, p * 1.5));
      cue.style.transform = `translate(${g.cote > 0 ? -48 + 62 * p : 48 - 62 * p}px, ${g.y}px)`;
    };
    document.addEventListener('touchstart', (e) => {
      g = null;
      if (e.touches.length !== 1) return;
      const t = e.touches[0], w = window.innerWidth;
      const cote = t.clientX < BORD ? 1 : t.clientX > w - BORD ? -1 : 0;
      if (!cote || carrousel(e.target)) return;
      g = { x: t.clientX, y: t.clientY, cote, dx: 0, parti: false };
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (!g) return;
      const t = e.touches[0];
      const dx = (t.clientX - g.x) * g.cote, dy = Math.abs(t.clientY - g.y);
      if (!g.parti) {
        if (dy > 18 && dy > dx) { g = null; return; } // (un défilement vertical)
        if (dx < 10) return;
        g.parti = true;
      }
      g.dx = Math.max(0, dx);
      g.y = t.clientY;
      poser();
    }, { passive: true });
    const lacher = (ok) => {
      if (!g) return;
      const go = ok && g.parti && g.dx >= SEUIL;
      g = null;
      cue.style.opacity = '0';
      cue.classList.remove('pret');
      if (go) retour();
    };
    document.addEventListener('touchend', () => lacher(true), { passive: true });
    document.addEventListener('touchcancel', () => lacher(false), { passive: true });
  }

  /* ---------- feuilles ---------- */
  const closers = new Map();
  BB.openSheet = function (sel, onClose) {
    const s = $(sel);
    if (!s) return;
    closers.set(sel, onClose);
    s._ferme = false;
    s.hidden = false;
    // une étape de l'historique : le retour en arrière la referme
    if (!(etat() && etat().feuille === sel)) history.pushState({ bb: ++depth, feuille: sel }, '');
    document.documentElement.classList.add('feuille'); // (CSS : ce qui est derrière cesse de flotter)
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('is-open')));
    const panel = s.querySelector('.sheet-panel');
    panel.setAttribute('tabindex', '-1');
    setTimeout(() => panel.focus({ preventScroll: true }), 60);
    stopFilm();
  };
  BB.closeSheet = function (sel, parHistorique) {
    const s = $(sel);
    if (!s || s.hidden || s._ferme) return;
    s._ferme = true;
    // refermée à la main (croix, glissé, ajout au sac) : son étape de l'historique s'en va aussi
    if (!parHistorique && etat() && etat().feuille === sel) { sautePop = true; history.back(); }
    s.classList.remove('is-open');
    const fn = closers.get(sel);
    closers.delete(sel);
    setTimeout(() => {
      s.hidden = true;
      if (!document.querySelector('.sheet.is-open')) document.documentElement.classList.remove('feuille');
      fn && fn();
      syncFilm();
    }, 420);
  };
  function initSheets() {
    document.querySelectorAll('.sheet').forEach((s) => {
      const sel = '#' + s.id;
      s.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) BB.closeSheet(sel); });
      // glisser vers le bas pour fermer (depuis la poignée ou le visuel)
      const panel = s.querySelector('.sheet-panel');
      let y0 = null, dy = 0;
      panel.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('.sheet-grab, .p-name, .p-foot') && !(e.target.closest('.p-body') && panel.querySelector('.p-body').scrollTop <= 0 && e.pointerType === 'touch')) return;
        y0 = e.clientY; dy = 0;
        panel.style.transition = 'none';
      });
      panel.addEventListener('pointermove', (e) => {
        if (y0 == null) return;
        dy = Math.max(0, e.clientY - y0);
        panel.style.transform = `translateY(${dy}px)`;
      });
      const end = () => {
        if (y0 == null) return;
        y0 = null;
        panel.style.transition = '';
        panel.style.transform = '';
        if (dy > 110) BB.closeSheet(sel);
      };
      panel.addEventListener('pointerup', end);
      panel.addEventListener('pointercancel', end);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') document.querySelectorAll('.sheet.is-open').forEach((s) => BB.closeSheet('#' + s.id));
    });
  }

  /* ---------- langue ---------- */
  function initLang() {
    const b = $('#lang-btn'), list = $('#lang-list'), choix = b && b.closest('.lang-choix');
    if (!b || !list || !choix) return;
    // la place du bouton fermé dans la barre : sa largeur naturelle (elle change avec FR / EN / ES / 中文)
    const cale = () => { choix.style.setProperty('--lang-w', b.offsetWidth + 'px'); };
    cale();
    document.fonts && document.fonts.ready.then(cale);
    new MutationObserver(cale).observe(b, { childList: true, subtree: true, characterData: true });
    let ouvert = false;
    const ouvrir = (on) => {
      ouvert = on;
      choix.classList.toggle('is-open', on);
      list.inert = !on;
      b.setAttribute('aria-expanded', String(on));
      if (on) { const cur = list.querySelector('[aria-current="true"]') || list.querySelector('a'); cur && cur.focus({ preventScroll: true }); }
    };
    b.addEventListener('click', () => { ouvrir(!ouvert); BB.sfx.play(ouvert ? 'open' : 'close'); });
    list.addEventListener('click', (e) => {
      const a = e.target.closest('[data-lang]');
      if (!a) return;
      e.preventDefault();
      ouvrir(false);
      b.focus();
      if (a.dataset.lang !== BB.lang) { BB.setLang(a.dataset.lang); BB.sfx.play('flip'); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ouvert) { ouvrir(false); b.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (ouvert && !e.target.closest('.lang-choix')) ouvrir(false); });
  }

  /* le QR code du décor pour ordinateur est écrit dans la page (tools/render-qr.py) */

  /* ---------- démarrage ---------- */
  function init() {
    // une visite comptée par session, sans rien qui désigne la personne (ni cookie, ni identifiant)
    try { if (BB.restoApi && BB.restoApi.stats && !sessionStorage.getItem('bb:vu')) { sessionStorage.setItem('bb:vu', '1'); BB.restoApi.stats.compter('visite'); } } catch (e) { /* navigation privée */ }
    BB.applyLang();
    initLang();
    initSheets();
    BB.hours.init();
    BB.carte.init();
    BB.shop.init();
    BB.resa.init();
    BB.fidelite && BB.fidelite.init();
    initTabs();
    route(true);
    initRetour();
    suivreFilm();
    suivreBarre();
    BB.splash(() => { filmAllowed = true; syncFilm(); });
    // le film se charge pendant que l'ouverture joue (après la première image)
    requestAnimationFrame(() => setTimeout(chargerFilm, 60));
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopFilm(); else syncFilm(); });
  }

  // (scripts différés : ils s'exécutent avant DOMContentLoaded, qui attend qu'ils soient tous là)
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
