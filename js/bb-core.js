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


  /* ---------- Sons : la palette produite d'avance (assets/audio/, fabriquée par tools/audio/build.py) ----------
     De vrais enregistrements (l'accordéon musette, le marimba, le tampon en bois, le sac kraft, le verre,
     la plancha…), tous passés dans la même chaîne d'effets et la même salle : une seule famille.
     Provenance et licences : tools/audio/SOURCES.md ; tout s'écoute dans lab/sons.html.
     Rien ne se charge avant le premier geste (règles de l'iPhone ; la première image n'attend rien) :
     au premier toucher, le sprite « ui » (Opus, ou AAC pour Safari) ; « cuisine » ensuite, au calme.
     Seule exception : quand l'ouverture attend « Entrer », ses octets sont pris d'avance, une fois la page
     chargée (rien n'est décodé avant le geste). Doux et discrets : ils suivent le mode silencieux de
     l'iPhone et se coupent d'un geste (haut-parleur de la barre du haut). Ouvert en file:// : pas de son.
     BB.sfx.play('nom', { delay, gain, i, force, power, dur, rate })   son ponctuel (delay en ms)
     BB.sfx.channel(gain)                     sous-bus qu'on coupe net (la bande-son du film) ; .voice('wind')
     Tout bouton ou lien sans son dédié fait un petit « toc » ; data-sfx="nom" en choisit un
     autre (data-sfx-i : sa note), data-sfx="none" le rend muet. Chaque son a ses vibrations (BB.haptic). */
  BB.sfx = (function () {
    const AC = window.AudioContext || window.webkitAudioContext;
    const BASE = (function () {
      try { return new URL('../assets/audio/', document.currentScript.src).href; } catch (e) { return 'assets/audio/'; }
    })();
    let ctx = null, bus = null;
    let on = BB.store.get('sound', true);
    let gestureAt = -1e9, lastAny = -1e9;
    const lastBy = {}, lastTake = {};

    /* les sons qui ne sont pas dans la palette : le plus proche [nom, réglages] */
    const ALIAS = {
      chip: ['tab'], letter: ['tab'], chord: ['entree'], chime: ['cadeau'], like: ['yes'], flick: ['flip'],
      dot: ['tab', { i: 7, gain: 0.35 }], arrive: ['tab', { i: 7, gain: 0.4 }],
      etiquette: ['tab', { rate: 2, gain: 0.3 }], // une étiquette de la fiche : la gamme, une octave plus haut
      chew: ['crunch', { gain: 0.35 }], crumbs: ['noix', { gain: 0.35 }], toss: ['whoosh', { gain: 0.6 }],
      lick: ['pop', { gain: 0.3, rate: 1.5 }], pan: ['avion'], neon: ['chalk'],
      // l'ancien atelier (pâte, four) : au plus proche
      pour: ['verse'], sugar: ['fizz', { gain: 0.6 }], drops: ['noix'], stir: ['roule'], pluck: ['fromage'], pat: ['pain'],
      roll: ['roule'], door: ['bol'], shut: ['bol'], tray: ['verre'], knob: ['key'], timer: ['ding'], place: ['bol'],
      tag: ['tab', { i: 5, gain: 0.4 }],
    };
    // les notes de « tab » (la gamme de l'ouverture : do pentatonique, de mi 5 à la 6), pour « letter » (m : note MIDI)
    const NOTES = [76, 79, 81, 84, 86, 88, 91, 93];
    // les sons accordés : ni hauteur ni niveau au hasard (les bruits, eux, varient un peu à chaque fois)
    const TONAL = { tab: 1, up: 1, down: 1, logo: 1, entree: 1, cadeau: 1, ding: 1, nope: 1, yes: 1, on: 1, vent: 1 };
    // sons qui peuvent légitimement se répéter vite (sinon : 50 ms minimum entre deux identiques)
    const GAP = { key: 0, tab: 0, etiquette: 0, crunch: 40, noix: 0, chew: 0, crumbs: 0, flap: 0, pan: 0, open: 150, close: 150, feuille: 20, tranche: 20, pain: 30, fromage: 30 };

    /* ---------- la banque : sons.json + deux sprites ---------- */
    let bank = null, bankP = null, bankRate = -1e9;
    const local = typeof location !== 'undefined' && location.protocol === 'file:'; // (fetch refusé en file://)
    const bufs = {}, shift = {}, loading = {};
    const opus = (function () {
      try {
        const a = document.createElement('audio');
        return !!(a.canPlayType('audio/ogg; codecs="opus"') || a.canPlayType('audio/ogg; codecs=opus'));
      } catch (e) { return false; }
    })();
    const order = opus ? ['ogg', 'm4a'] : ['m4a', 'ogg'];
    const bytes = {};
    const get = (url, json) => fetch(url, json ? { cache: 'no-cache' } : { priority: 'low' }).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return json ? r.json() : r.arrayBuffer();
    });
    function loadBank() {
      if (local) return Promise.reject(new Error('file://'));
      if (!bankP && performance.now() - bankRate > 10000) {
        bankP = get(BASE + 'sons.json', true).then((b) => { bank = b; flush(); return b; })
          .catch((e) => { bankP = null; bankRate = performance.now(); pending.length = 0; throw e; });
      }
      return bankP || Promise.reject(new Error('plus tard'));
    }
    // les octets seulement (pas de décodage : il faut un AudioContext, donc un geste)
    function fetchBytes(sp, k) {
      const key = sp + ':' + order[k];
      if (!bytes[key]) bytes[key] = loadBank().then((b) => get(BASE + b.fichiers[sp][order[k]]));
      return bytes[key];
    }
    function decode(ab) {
      return new Promise((res, rej) => {
        const p = ctx.decodeAudioData(ab, res, rej); // (Safari ancien : seulement les rappels)
        if (p && p.then) p.then(res, rej);
      });
    }
    function loadSprite(sp) {
      if (!ctx) return Promise.reject(new Error('pas de contexte'));
      if (!loading[sp]) {
        const essai = (k) => fetchBytes(sp, k).then((ab) => decode(ab.slice(0)))
          .catch((e) => { if (k + 1 < order.length) return essai(k + 1); throw e; });
        loading[sp] = loadBank().then(() => essai(0)).then((buf) => {
          bufs[sp] = buf;
          shift[sp] = aligner(buf, bank.fichiers[sp].sync);
          flush();
          return buf;
        }).catch((e) => { loading[sp] = null; throw e; });
      }
      return loading[sp];
    }
    // le décodeur AAC peut décaler tout le sprite de quelques ms (son amorce) : on le mesure sur les
    // premiers sons, là où l'onde franchit 0,003 (instants notés par build.py)
    function aligner(buf, sync) {
      if (!sync || !sync.length) return 0;
      const d = buf.getChannelData(0), sr = buf.sampleRate, ecarts = [];
      sync.forEach((t) => {
        const a = Math.max(0, Math.floor((t - 0.06) * sr)), b = Math.min(d.length, Math.floor((t + 0.06) * sr));
        for (let i = a; i < b; i++) if (Math.abs(d[i]) > 0.003) { ecarts.push(i / sr - t); break; }
      });
      if (!ecarts.length) return 0;
      ecarts.sort((x, y) => x - y);
      const m = ecarts[ecarts.length >> 1];
      return Math.abs(m) < 0.06 ? m : 0;
    }
    function decodeAll() {
      loadSprite('ui').then(() => {
        const plusTard = () => loadSprite('cuisine').catch(() => {});
        const eco = navigator.connection && navigator.connection.saveData;
        if (eco) return; // économie de données : la cuisine viendra quand on la demandera
        if (window.requestIdleCallback) requestIdleCallback(plusTard, { timeout: 3000 });
        else setTimeout(plusTard, 800);
      }).catch(() => {});
    }

    /* les sons demandés pendant le chargement : joués s'il est encore temps (≤ 120 ms de retard) */
    const pending = [];
    function flush() {
      if (!pending.length) return;
      const now = performance.now();
      for (let k = pending.length - 1; k >= 0; k--) {
        const p = pending[k];
        const reste = (p.opts.delay || 0) - (now - p.at);
        if (reste < -120) { pending.splice(k, 1); continue; }
        const e = bank && bank.sons[p.nom];
        if (bank && !e) { pending.splice(k, 1); continue; }
        if (e && bufs[e.f]) {
          pending.splice(k, 1);
          start(p.nom, Object.assign({}, p.opts, { delay: Math.max(0, reste) }), p.dst);
        }
      }
    }

    /* bus principal : volume général + limiteur doux */
    function makeBus(c) {
      const master = c.createGain();
      master.gain.value = 0.8;
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -10;
      lim.knee.value = 6;
      lim.ratio.value = 8;
      lim.attack.value = 0.002;
      lim.release.value = 0.12;
      master.connect(lim).connect(c.destination);
      return master;
    }

    /* déblocage : il faut un geste de l'utilisateur */
    function unlock() {
      gestureAt = performance.now();
      if (!on || !AC) return;
      if (!ctx) {
        try {
          // « ambient » : se mélange à la musique en cours et respecte le mode silencieux
          if (navigator.audioSession) navigator.audioSession.type = 'ambient';
        } catch (e) { /* API absente */ }
        try {
          ctx = new AC();
          bus = makeBus(ctx);
        } catch (e) {
          ctx = null;
          return;
        }
        decodeAll();
      }
      if (ctx.state !== 'running') {
        ctx.resume().catch(() => {});
        try {
          // iOS : un tampon muet joué pendant le geste ouvre la sortie audio
          const s = ctx.createBufferSource();
          s.buffer = ctx.createBuffer(1, 1, 22050);
          s.connect(ctx.destination);
          s.start(0);
        } catch (e) { /* rien */ }
      }
    }
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((type) => {
      window.addEventListener(type, unlock, { capture: true, passive: true });
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend().catch(() => {});
        else if (on) ctx.resume().catch(() => {});
      });
    }
    /* l'ouverture attend « Entrer » : ses octets d'avance, une fois la page chargée, au calme */
    function prefetch() {
      if (!on || !AC || !window.fetch || location.protocol === 'file:') return;
      if (navigator.connection && navigator.connection.saveData) return;
      fetchBytes('ui', 0).catch(() => {});
    }
    window.addEventListener('load', () => {
      if (!document.getElementById('splash-go')) return;
      const go = () => prefetch();
      if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 });
      else setTimeout(go, 600);
    }, { once: true });

    /* contexte utilisable maintenant (sinon rien : pas de sons en attente rejoués d'un coup) */
    function live() {
      if (!on || !ctx) return null;
      if (ctx.state === 'running') return ctx;
      if (ctx.state === 'suspended' && performance.now() - gestureAt < 400) return ctx;
      return null;
    }

    /* un nom (ou son alias) → le son de la palette et ses réglages */
    function resolve(name, opts) {
      if (name === 'letter') { // l'ancienne lettre de l'ouverture (m : sa note) → la lame la plus proche, accordée
        const m = opts.m || 72;
        let i = 0;
        NOTES.forEach((n, k) => { if (Math.abs(n - m) < Math.abs(NOTES[i] - m)) i = k; });
        return ['tab', Object.assign({}, opts, { i, rate: Math.pow(2, (m - NOTES[i]) / 12) })];
      }
      const a = ALIAS[name];
      if (!a) return [name, opts];
      const r = a[1] || {}, o = Object.assign({}, r, opts);
      if (r.gain != null) o.gain = r.gain * (opts.gain != null ? opts.gain : 1);
      if (r.rate != null) o.rate = r.rate * (opts.rate || 1);
      return [a[0], o];
    }

    function start(nom, opts, dst) {
      const c = ctx, e = bank.sons[nom], buf = bufs[e.f];
      const n = e.t.length;
      let k;
      if (e.i) k = (((opts.i | 0) % n) + n) % n; // la note : par son rang
      else { // une prise au hasard, jamais deux fois la même de suite
        k = Math.floor(Math.random() * n);
        if (n > 1 && k === lastTake[nom]) k = (k + 1) % n;
      }
      lastTake[nom] = k;
      const [o, d] = e.t[k];
      const tonal = !!TONAL[nom];
      const rate = (opts.rate || 1) * (tonal ? 1 : Math.pow(2, (Math.random() * 2 - 1) * 0.3 / 12)); // ±30 cents
      let v = (opts.gain != null ? opts.gain : 1) * (opts.force != null ? opts.force : 1) *
        (opts.power != null ? Math.min(1.2, Math.max(0.2, opts.power)) : 1);
      if (!tonal) v *= Math.pow(10, (Math.random() * 2 - 1) * 1.5 / 20); // ±1,5 dB
      const t = c.currentTime + 0.005 + Math.max(0, opts.delay || 0) / 1000;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = c.createGain();
      g.gain.value = v;
      let len = d;
      if (e.dur && opts.dur > 0 && opts.dur + 0.25 < d) { // une durée demandée : on s'arrête en fondu
        len = opts.dur + 0.25;
        g.gain.setValueAtTime(v, t + opts.dur / rate);
        g.gain.linearRampToValueAtTime(0.0001, t + len / rate);
      }
      src.connect(g).connect(dst);
      src.onended = () => { try { g.disconnect(); } catch (er) { /* déjà fait */ } };
      src.start(t, Math.max(0, o + (shift[e.f] || 0)), len);
    }

    function emit(name, opts, dst) {
      lastAny = performance.now();
      if (BB.haptic) BB.haptic.pour(name);
      const c = live();
      if (!c || !dst || local) return;
      const now = performance.now();
      if (!(opts.delay > 0) && now - (lastBy[name] || -1e9) < (GAP[name] != null ? GAP[name] : 50)) return;
      lastBy[name] = now;
      if (window.KK_SFX_LOG) window.KK_SFX_LOG.push(name); // test : liste des sons joués
      const [nom, o] = resolve(name, opts);
      const e = bank && bank.sons[nom];
      if (bank && !e) return;
      if (e && bufs[e.f]) {
        try { start(nom, o, dst); } catch (er) { /* audio indisponible */ }
        return;
      }
      // pas encore chargé : il attend un peu (le tout premier geste, l'ouverture)
      if (pending.length < 24) pending.push({ nom, opts: o, at: now, dst });
      if (e) loadSprite(e.f).catch(() => {});
      else loadBank().then((b) => { const x = b.sons[nom]; if (x) loadSprite(x.f).catch(() => {}); }).catch(() => {});
    }
    const play = (name, opts = {}) => emit(name, opts, bus);

    /* voix continue (le vent du film) : une boucle de la palette, réglée par level(0..1) */
    const VOICES = { wind: 'vent' };
    function voice(name, dst) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(dst);
      let src = null, stopped = false, lvl = 0;
      const nom = VOICES[name];
      const go = () => {
        const e = bank && bank.sons[nom];
        if (stopped || !e || !bufs[e.f]) return;
        const [o, d] = e.t[0], s = o + (shift[e.f] || 0);
        src = ctx.createBufferSource();
        src.buffer = bufs[e.f];
        src.loop = true;
        src.loopStart = s;
        src.loopEnd = s + d;
        src.connect(g);
        src.start(ctx.currentTime, s);
        g.gain.setTargetAtTime(lvl, ctx.currentTime, 0.4);
      };
      if (nom) loadBank().then((b) => b.sons[nom] && loadSprite(b.sons[nom].f)).then(go).catch(() => {});
      return {
        level(x) {
          lvl = 0.9 * Math.max(0, Math.min(1, x));
          if (src) g.gain.setTargetAtTime(lvl, ctx.currentTime, 0.4);
        },
        stop() {
          if (stopped) return;
          stopped = true;
          g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
          if (src) src.stop(ctx.currentTime + 0.8);
          setTimeout(() => g.disconnect(), 1000);
        },
      };
    }

    /* sous-bus qu'on peut couper net (le film qu'on quitte) */
    function channel(gain = 1) {
      let node = null;
      const voices = new Set();
      const get = () => {
        const c = live();
        if (!c) return null;
        if (!node) {
          node = c.createGain();
          node.gain.value = gain;
          node.connect(bus);
        }
        return node;
      };
      return {
        play(name, opts = {}) { emit(name, opts, get()); },
        voice(name) {
          const dst = get();
          if (!dst || !VOICES[name]) return null;
          const v = voice(name, dst);
          voices.add(v);
          return v;
        },
        cut() {
          voices.forEach((v) => v.stop());
          voices.clear();
          if (!node) return;
          const n = node;
          node = null;
          n.gain.setTargetAtTime(0, n.context.currentTime, 0.03);
          setTimeout(() => n.disconnect(), 400);
        },
      };
    }

    /* « toc » par défaut : un clic sur un bouton ou un lien qui n'a pas joué de son dédié */
    let dispatchAt = 0;
    const interne = (e) => e.target && e.target.closest && e.target.closest('[data-bb-haptic]'); // (le tic de l'iPhone)
    window.addEventListener('click', (e) => { if (!interne(e)) dispatchAt = performance.now(); }, true);
    window.addEventListener('click', (e) => {
      if (lastAny >= dispatchAt || interne(e)) return;
      const el = e.target.closest && e.target.closest('button, a[href], summary, [role="button"], [data-sfx]');
      if (!el || el.disabled) return;
      const s = el.closest('[data-sfx]');
      const name = s ? s.dataset.sfx : 'tap';
      if (name !== 'none') play(name, { i: s && s.dataset.sfxI ? +s.dataset.sfxI : 0 });
    });

    /* latence de sortie estimée (s) : pour caler une animation sur un son */
    const latency = () => (ctx ? (ctx.outputLatency || ctx.baseLatency || 0) + 0.005 : 0);

    return {
      play, channel, unlock, latency, prefetch,
      supported: !!AC,
      /* pour le labo : la palette, et une promesse quand tout est décodé */
      names: () => loadBank().then((b) => Object.keys(b.sons)),
      ready: () => (ctx ? Promise.all([loadSprite('ui'), loadSprite('cuisine')]) : Promise.reject(new Error('pas de geste'))),
      crunch: (power = 1) => play('crunch', { power }),
      pop: () => play('pop'),
      stamp: () => play('stamp'),
      ding: () => play('ding'),
      tick: () => play('key'),
      nope: () => play('nope'),
      flick: () => play('flick'),
      get on() { return on; },
      set on(v) {
        on = !!v;
        BB.store.set('sound', on);
        if (on) unlock();
        else if (ctx) ctx.suspend().catch(() => {});
      },
    };
  })();

  /* ---------- Vibrations : le geste se sent aussi sous le doigt ----------
     BB.haptic('nom') : tick (une sélection), add (dans le sac), stamp (le tampon), success (c'est fait),
     error (non), cadeau (un cadeau débloqué), pret (la commande est prête).
     Les sons les déclenchent d'eux-mêmes (BB.sfx.play('add') → 'add'), seulement pendant un vrai geste.
     Android : l'API Vibration, des impulsions courtes et légères. iPhone : pas d'API ; depuis iOS 18,
     basculer un interrupteur <input type="checkbox" switch> fait faire au système son petit « tic » :
     on en bascule un, caché, pendant le geste (un tic par bascule : les motifs deviennent des tics espacés).
     Réglage « vibrations » : BB.haptic.on (mémorisé, actif par défaut ; indépendant du son).
     BB.vibrate(ms | motif) : l'ancienne porte, branchée ici. */
  BB.haptic = (function () {
    const PAT = { tick: 8, add: 14, stamp: 22, success: [12, 70, 18], error: [26, 60, 26], cadeau: [12, 50, 12, 50, 34], pret: [60, 60, 60] };
    const TICS = { tick: [0], add: [0], stamp: [0], success: [0, 110], error: [0, 90, 180], cadeau: [0, 80, 160, 300], pret: [0, 140, 280] };
    const DU_SON = { tab: 'tick', key: 'tick', up: 'tick', down: 'tick', on: 'tick', chip: 'tick', add: 'add', stamp: 'stamp', nope: 'error', ding: 'success', logo: 'success', yes: 'success', cadeau: 'cadeau', chime: 'cadeau' };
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
