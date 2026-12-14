/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — noyau : hasard seedé, maths, couleurs, SVG, stockage, sons
   Scripts classiques (pas de modules) : le site s'ouvre aussi en file://
   ========================================================================== */
(function () {
  'use strict';

  const BB = (window.BB = window.BB || {});
  const SVGNS = 'http://www.w3.org/2000/svg';

  BB.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Hasard déterministe (mulberry32) ---------- */
  BB.rng = function (seed) {
    let a = seed >>> 0;
    const r = function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = (min, max) => min + r() * (max - min);
    r.int = (min, max) => Math.floor(min + r() * (max - min + 1));
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.sign = () => (r() < 0.5 ? -1 : 1);
    return r;
  };

  /* FNV-1a : une chaîne → une graine */
  BB.hash = function (str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  };

  BB.newSeed = () => (Math.random() * 4294967296) >>> 0;

  /* Bruit simplex 2D seedé (Gustavson) → [-1, 1] */
  BB.noise2 = function (seed) {
    const r = BB.rng(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = p[i]; p[i] = p[j]; p[j] = t;
    }
    const perm = new Uint8Array(512), pm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm[i] = perm[i] % 12; }
    const G = [1, 1, -1, 1, 1, -1, -1, -1, 1, 0, -1, 0, 1, 0, -1, 0, 0, 1, 0, -1, 0, 1, 0, -1];
    const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
    return function (xin, yin) {
      const s = (xin + yin) * F2;
      const i = Math.floor(xin + s), j = Math.floor(yin + s);
      const t = (i + j) * G2;
      const x0 = xin - i + t, y0 = yin - j + t;
      const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      let n = 0, tt, g;
      tt = 0.5 - x0 * x0 - y0 * y0;
      if (tt > 0) { g = pm[ii + perm[jj]] * 2; tt *= tt; n += tt * tt * (G[g] * x0 + G[g + 1] * y0); }
      tt = 0.5 - x1 * x1 - y1 * y1;
      if (tt > 0) { g = pm[ii + i1 + perm[jj + j1]] * 2; tt *= tt; n += tt * tt * (G[g] * x1 + G[g + 1] * y1); }
      tt = 0.5 - x2 * x2 - y2 * y2;
      if (tt > 0) { g = pm[ii + 1 + perm[jj + 1]] * 2; tt *= tt; n += tt * tt * (G[g] * x2 + G[g + 1] * y2); }
      return 70 * n;
    };
  };

  /* ---------- Maths ---------- */
  BB.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  BB.lerp = (a, b, t) => a + (b - a) * t;
  BB.prog = (t, a, b) => BB.clamp((t - a) / (b - a)); // avancement de t dans [a, b]
  BB.TAU = Math.PI * 2;
  BB.angDiff = (a, b) => {
    let d = (a - b) % BB.TAU;
    if (d > Math.PI) d -= BB.TAU;
    if (d < -Math.PI) d += BB.TAU;
    return d;
  };

  BB.ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: (t) => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    outElastic: (t) =>
      t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  };

  /* ---------- Couleurs ---------- */
  BB.hex2rgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  BB.rgb2hex = (r, g, b) =>
    '#' + [r, g, b].map((v) => Math.round(BB.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  BB.mix = (a, b, t) => {
    const A = BB.hex2rgb(a), B = BB.hex2rgb(b);
    return BB.rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  };
  BB.shade = (c, amt) => (amt >= 0 ? BB.mix(c, '#ffffff', amt) : BB.mix(c, '#000000', -amt));

  /* ---------- SVG ---------- */
  BB.svg = function (tag, attrs, parent) {
    const el = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };

  let uidCount = 0;
  BB.uid = (p) => (p || 'bb') + (++uidCount).toString(36);

  const f = (n) => Math.round(n * 100) / 100;
  BB.f = f;

  /* Catmull-Rom fermé → courbes de Bézier. tension 0 = polygone, 1 = lisse */
  BB.closedPath = function (pts, tension = 1) {
    const n = pts.length;
    if (n < 3) return '';
    const k = tension / 6;
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) * k) + ' ' + f(p1[1] + (p2[1] - p0[1]) * k) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) * k) + ' ' + f(p2[1] - (p3[1] - p1[1]) * k) + ' ' +
        f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + 'Z';
  };

  /* Catmull-Rom ouvert (fissures, filets) */
  BB.openPath = function (pts) {
    const n = pts.length;
    if (n < 2) return '';
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' +
        f(p2[0]) + ' ' + f(p2[1]);
    }
    return d;
  };

  /* ---------- Animation ---------- */
  BB.tween = (dur, fn, ease = BB.ease.linear) =>
    new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.max(0, Math.min(1, (now - t0) / dur)); // (l'horodatage de l'image peut précéder t0)
        fn(ease(p), p);
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  BB.wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Formats ---------- */
  const nfEUR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  BB.fmtPrice = (n) => nfEUR.format(n);
  BB.pad = (n, l = 4) => String(n).padStart(l, '0');

  /* Heure de Paris, quel que soit le fuseau du visiteur */
  BB.parisNow = function () {
    try {
      return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
    } catch (e) {
      return new Date();
    }
  };

  /* ---------- Stockage local (maquette ; en prod → base de données) ---------- */
  BB.store = {
    get(k, d) {
      try {
        const v = localStorage.getItem('bb:' + k);
        return v == null ? d : JSON.parse(v);
      } catch (e) { return d; }
    },
    set(k, v) {
      try { localStorage.setItem('bb:' + k, JSON.stringify(v)); } catch (e) { /* navigation privée */ }
    },
    del(k) {
      try { localStorage.removeItem('bb:' + k); } catch (e) { /* idem */ }
    },
  };

  /* ---------- Petit bus d'événements ---------- */
  const listeners = {};
  BB.on = (ev, fn) => ((listeners[ev] = listeners[ev] || []).push(fn));
  BB.emit = (ev, data) => (listeners[ev] || []).forEach((fn) => fn(data));


  /* ---------- Plus de son : seulement des vibrations, au doigt ----------
     Le site est muet. BB.sfx garde sa forme (les modules l'appellent partout : BB.sfx.play('add')…),
     mais chaque « son » ne fait plus que sa vibration (BB.haptic, plus bas), et seulement pendant un vrai geste.
     Tout bouton ou lien fait un léger tic ; data-sfx="nom" en choisit un autre, data-sfx="none" le rend muet. */
  BB.sfx = (function () {
    let lastAny = -1e9;
    const play = (name) => { lastAny = performance.now(); if (BB.haptic) BB.haptic.pour(name); };
    const channel = () => ({ play, voice: () => null, cut() {} });
    /* le tic par défaut : un clic sur un bouton ou un lien qui n'a pas déjà vibré */
    let dispatchAt = 0;
    const interne = (e) => e.target && e.target.closest && e.target.closest('[data-bb-haptic]'); // (le tic de l'iPhone)
    window.addEventListener('click', (e) => { if (!interne(e)) dispatchAt = performance.now(); }, true);
    window.addEventListener('click', (e) => {
      if (lastAny >= dispatchAt || interne(e)) return;
      const el = e.target.closest && e.target.closest('button, a[href], summary, [role="button"], [data-sfx]');
      if (!el || el.disabled) return;
      const s = el.closest('[data-sfx]');
      const name = s ? s.dataset.sfx : 'tap';
      if (name !== 'none') play(name);
    });
    const noop = () => {};
    return {
      play, channel, unlock: noop, prefetch: noop, latency: () => 0,
      supported: false, on: false,
      names: () => Promise.resolve([]), ready: () => Promise.resolve(),
      crunch: () => play('crunch'), pop: () => play('pop'), stamp: () => play('stamp'), ding: () => play('ding'),
      tick: () => play('key'), nope: () => play('nope'), flick: () => play('flick'),
    };
  })();

  /* ---------- Vibrations : le geste se sent aussi sous le doigt ----------
     BB.haptic('nom') : tick (une sélection), add (dans le sac), stamp (le tampon), success (c'est fait),
     error (non), cadeau (un cadeau débloqué), pret (la commande est prête).
     BB.sfx.play('add') → 'add' (l'ancien nom du son), seulement pendant un vrai geste.
     Android : l'API Vibration, des impulsions courtes et légères. iPhone : pas d'API ; depuis iOS 18,
     basculer un interrupteur <input type="checkbox" switch> fait faire au système son petit « tic » :
     on en bascule un, caché, pendant le geste (un tic par bascule : les motifs deviennent des tics espacés).
     Réglage « vibrations » : BB.haptic.on (mémorisé, actif par défaut).
     BB.vibrate(ms | motif) : l'ancienne porte, branchée ici. */
  BB.haptic = (function () {
    const PAT = { tick: 8, add: 14, stamp: 22, success: [12, 70, 18], error: [26, 60, 26], cadeau: [12, 50, 12, 50, 34], pret: [60, 60, 60] };
    const TICS = { tick: [0], add: [0], stamp: [0], success: [0, 110], error: [0, 90, 180], cadeau: [0, 80, 160, 300], pret: [0, 140, 280] };
    const DU_SON = { tap: 'tick', tab: 'tick', key: 'tick', up: 'tick', down: 'tick', on: 'tick', chip: 'tick', flip: 'tick', flick: 'tick', like: 'tick', add: 'add', stamp: 'stamp', nope: 'error', ding: 'success', logo: 'success', yes: 'success', cadeau: 'cadeau', chime: 'cadeau' };
    let on = BB.store.get('haptic', true);
    let gesteA = -1e9, dernier = -1e9;
    const nav = typeof navigator !== 'undefined' ? navigator : {};
    const android = typeof nav.vibrate === 'function';
    const ios = !android && typeof document !== 'undefined' && (
      /iPhone|iPad|iPod/.test(nav.userAgent || '') || (/Macintosh/.test(nav.userAgent || '') && nav.maxTouchPoints > 1));
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach((t) => window.addEventListener(t, () => { gesteA = performance.now(); }, { capture: true, passive: true }));
    // un vrai geste en cours (l'iPhone ne fait son tic que pendant le geste)
    const enGeste = () => {
      const ua = nav.userActivation;
      return ua ? ua.isActive : performance.now() - gesteA < 1000;
    };
    const dejaTouche = () => {
      const ua = nav.userActivation;
      return ua ? ua.hasBeenActive : gesteA > 0;
    };
    function tic() {
      const lab = document.createElement('label');
      lab.setAttribute('aria-hidden', 'true');
      lab.setAttribute('data-bb-haptic', '');
      lab.style.display = 'none';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.setAttribute('switch', '');
      inp.tabIndex = -1;
      lab.appendChild(inp);
      lab.addEventListener('click', (e) => e.stopPropagation());
      document.head.appendChild(lab);
      try { lab.click(); } finally { lab.remove(); }
    }
    function haptic(nom) {
      if (!on || !PAT[nom]) return;
      const now = performance.now();
      if (now - dernier < 90) return; // le son et l'ancienne porte BB.vibrate peuvent arriver ensemble
      try {
        if (android) {
          if (!dejaTouche()) return; // (Chrome refuse avant tout geste)
          dernier = now;
          nav.vibrate(PAT[nom]);
        } else if (ios && enGeste()) {
          dernier = now;
          TICS[nom].forEach((dt) => (dt ? setTimeout(tic, dt) : tic()));
        }
      } catch (e) { /* pas de vibreur */ }
    }
    haptic.pour = (son) => { if (DU_SON[son] && enGeste()) haptic(DU_SON[son]); };
    haptic.noms = Object.keys(PAT);
    haptic.supported = android || ios;
    Object.defineProperty(haptic, 'on', {
      get: () => on,
      set: (v) => { on = !!v; BB.store.set('haptic', on); },
    });
    return haptic;
  })();
  BB.vibrate = (p) => BB.haptic(Array.isArray(p) ? 'pret' : p >= 30 ? 'success' : p >= 18 ? 'stamp' : 'tick');
})();
