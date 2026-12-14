/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — l'ouverture, avec LEUR logo : le volcan vert peint au pinceau et son contour
   blanc, vectorisés tels quels (js/bb-logo.js), posés sur un écusson charbon comme sur leur
   enseigne. « BOUGNAT » et « BURGER » s'enroulent autour, en Caprasimo, grasse et chaleureuse.
   Muette (le site n'a plus de son : seulement des vibrations, au doigt) et sans bouton :
   · l'écusson descend se poser sur le paysage, son ombre de contact se resserre sous lui ;
   · le vert se peint d'un coup de pinceau, puis le contour blanc ;
   · les lettres s'impriment une à une (un tampon : légère descente, l'encre se pose) ;
   · un reflet de lumière traverse l'écusson, puis tout s'efface sur l'appli.
   ~2,6 s ; un toucher la passe ; une fois par session ; ?intro la rejoue. Mouvement réduit : posée d'un coup.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const S = (tag, attrs, parent) => BB.svg(tag, attrs, parent);

  // Caprasimo : des lettres grasses aux empattements doux, esprit Cooper
  const FONTS = {
    titre: { family: 'Caprasimo', size: 40, spacing: 2, cap: 0.72, weight: 400 },
  };

  const CX = 200, CY = 200;   // centre de l'écusson (viewBox 400 × 400)
  const R_DISC = 178;         // l'écusson
  const R_WORDS = 128;        // ligne de base du mot du haut (le mot du bas lui fait face, contre l'autre bord)
  const VOLCANO_W = 228;      // largeur du volcan dans l'écusson

  function build(root, font) {
    const L = BB.LOGO;
    const svg = S('svg', { viewBox: '0 0 400 400', role: 'img', 'aria-label': 'Bougnat Burger' }, root);
    const defs = S('defs', {}, svg);
    defs.innerHTML = `
      <radialGradient id="sp-disc" cx="0.42" cy="0.36" r="0.75">
        <stop offset="0" stop-color="#43291A"/><stop offset="0.6" stop-color="#2E1C12"/><stop offset="1" stop-color="#1E120B"/>
      </radialGradient>
      <radialGradient id="sp-halo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0.7" stop-color="#6B3E22" stop-opacity="0.28"/><stop offset="1" stop-color="#6B3E22" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="sp-ombre" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.6" stop-color="#000" stop-opacity="0.22"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="sp-lustre" cx="0.3" cy="0.22" r="0.7">
        <stop offset="0" stop-color="#FFE9CF" stop-opacity="0.16"/><stop offset="0.45" stop-color="#FFE9CF" stop-opacity="0.04"/><stop offset="1" stop-color="#000" stop-opacity="0.22"/>
      </radialGradient>
      <linearGradient id="sp-balayage" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#FFF6E4" stop-opacity="0"/><stop offset="0.5" stop-color="#FFF6E4" stop-opacity="0.13"/><stop offset="1" stop-color="#FFF6E4" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="sp-disc-clip"><circle cx="200" cy="200" r="178"/></clipPath>
      <linearGradient id="sp-glint" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>`;

    /* l'écusson : ombre douce, disque charbon, filets, deux losanges entre les mots */
    // l'ombre de contact (hors du groupe de l'écusson : elle se resserre quand il se pose)
    const shadow = S('ellipse', { class: 'sp-shadow', cx: CX, cy: CY + R_DISC + 10, rx: R_DISC * 0.78, ry: 16, fill: 'url(#sp-ombre)' }, svg);
    const disc = S('g', { class: 'sp-disc' }, svg);
    S('circle', { cx: CX, cy: CY + 6, r: R_DISC + 14, fill: 'url(#sp-halo)' }, disc);
    S('circle', { cx: CX, cy: CY, r: R_DISC, fill: 'url(#sp-disc)' }, disc);
    // la jante du hublot (vert du logo) et son biseau
    S('circle', { cx: CX, cy: CY, r: R_DISC - 5, fill: 'none', stroke: '#7C8A3A', 'stroke-width': 10 }, disc); // jante olive
    S('circle', { cx: CX, cy: CY, r: R_DISC - 10.5, fill: 'none', stroke: L.green, 'stroke-width': 1.6 }, disc); // filet du vert du logo
    S('circle', { cx: CX, cy: CY, r: R_DISC - 11, fill: 'none', stroke: '#0E0906', 'stroke-opacity': 0.55, 'stroke-width': 3 }, disc);
    S('path', { d: `M${CX - 150} ${CY - 60}A160 160 0 0 1 ${CX - 40} ${CY - 158}`, fill: 'none', stroke: '#FBF4E6', 'stroke-opacity': 0.16, 'stroke-width': 5, 'stroke-linecap': 'round' }, disc);
    S('circle', { cx: CX, cy: CY, r: R_WORDS - 10, fill: 'none', stroke: '#FBF4E6', 'stroke-opacity': 0.14, 'stroke-width': 1.2, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }, disc);
    [-1, 1].forEach((side) => {
      const x = CX + side * (R_WORDS + 17), y = CY;
      S('path', { d: `M${x} ${y - 6}L${x + 5} ${y}L${x} ${y + 6}L${x - 5} ${y}Z`, fill: L.green }, disc);
    });

    // le volume du disque : lumière haute à gauche, bord assombri (comme une plaque émaillée)
    S('circle', { cx: CX, cy: CY, r: R_DISC, fill: 'url(#sp-lustre)', 'pointer-events': 'none' }, disc);
    /* le volcan, tel quel : l'aplat vert puis le contour blanc, chacun révélé par un coup de pinceau */
    const s = VOLCANO_W / L.w;
    const vh = L.h * s;
    const vx = CX - VOLCANO_W / 2, vy = CY - vh / 2 + 8;
    const volcano = S('g', { class: 'sp-volcano', transform: `translate(${BB.f(vx)} ${BB.f(vy)}) scale(${Math.round(s * 1000) / 1000})` }, svg);
    const mkReveal = (id, seed) => {
      const cp = S('clipPath', { id }, defs);
      // un bord de pinceau irrégulier qui balaie de gauche à droite (on anime sa translation)
      const r = BB.rng(seed);
      const edge = [];
      for (let y = -30; y <= L.h + 30; y += 18) edge.push([(r() - 0.5) * 26, y]);
      const d = `M${-L.w - 60} -30 ` + edge.map(([x, y]) => `L${BB.f(x)} ${BB.f(y)}`).join(' ') + ` L${-L.w - 60} ${L.h + 30}Z`;
      return S('path', { d }, cp);
    };
    const revGreen = mkReveal('sp-rev-green', 3);
    const revWhite = mkReveal('sp-rev-white', 9);
    const gGreen = S('g', { 'clip-path': 'url(#sp-rev-green)' }, volcano);
    S('path', { d: L.dGreen, fill: L.green, 'fill-rule': 'evenodd' }, gGreen);
    const gWhite = S('g', { 'clip-path': 'url(#sp-rev-white)' }, volcano);
    S('path', { d: L.dWhite, fill: '#FFFFFF', 'fill-rule': 'evenodd' }, gWhite);
    // un reflet qui traverse le vert à la fin
    const glintClip = S('clipPath', { id: 'sp-glint-clip' }, defs);
    S('path', { d: L.dGreen }, glintClip);
    const glintG = S('g', { 'clip-path': 'url(#sp-glint-clip)' }, volcano);
    const glint = S('rect', { x: -140, y: -20, width: 100, height: L.h + 40, fill: 'url(#sp-glint)', opacity: 0 }, glintG);

    /* ---------- les mots, lettre par lettre, posés sur l'arc ---------- */
    const words = S('g', { class: 'sp-words' }, svg);
    const letters = [];
    const measure = S('text', { x: -999, y: -999, 'font-family': `'${font.family}'`, 'font-size': font.size, 'font-weight': font.weight }, svg);
    const widthOf = (ch) => { measure.textContent = ch; return measure.getComputedTextLength() || font.size * 0.7; };
    const cap = font.size * font.cap;
    function place(word, top) {
      const ws = [...word].map(widthOf);
      const R = top ? R_WORDS : R_WORDS + cap;          // rayon de la ligne de base
      const Rm = top ? R + cap * 0.35 : R - cap * 0.35;   // l'arc est mesuré au milieu des lettres
      const total = ws.reduce((a, b) => a + b, 0) + font.spacing * (ws.length - 1);
      let acc = -total / 2;
      [...word].forEach((ch, i) => {
        const mid = acc + ws[i] / 2;
        acc += ws[i] + font.spacing;
        const th = mid / Rm;
        const x = CX + R * Math.sin(th);
        const y = top ? CY - R * Math.cos(th) : CY + R * Math.cos(th);
        const rot = top ? (th * 180) / Math.PI : (-th * 180) / Math.PI;
        const g = S('g', { transform: `translate(${BB.f(x)} ${BB.f(y)}) rotate(${BB.f(rot)})` }, words);
        const inner = S('g', { class: 'sp-l' }, g); // on anime ce groupe (jamais le <text> : WebKit)
        const attrs = { 'text-anchor': 'middle', 'font-family': `'${font.family}', Georgia, serif`, 'font-size': font.size, 'font-weight': font.weight };
        // le nom se lit en blanc crème du début à la fin (impression en deux couleurs : crème et olive)
        const shadow = S('text', { ...attrs, x: 1.8, y: 2.4, fill: '#7C8A3A' }, inner);
        const body = S('text', { ...attrs, fill: '#FBF4E6' }, inner);
        shadow.textContent = ch; body.textContent = ch;
        letters.push({ g: inner, body, shadow });
      });
    }
    place('BOUGNAT', true);
    place('BURGER', false);
    measure.remove();

    // le reflet de lumière qui traverse tout l'écusson à la fin (au-dessus des mots)
    const sheenG = S('g', { 'clip-path': 'url(#sp-disc-clip)', 'pointer-events': 'none' }, svg);
    const sheen = S('rect', { x: -260, y: -40, width: 200, height: 480, fill: 'url(#sp-balayage)', opacity: 0 }, sheenG);

    return { svg, disc, shadow, revGreen, revWhite, glint, sheen, letters, L };
  }

  /* ---------- animation ---------- */
  const anim = (el, frames, opts) => (el.animate ? el.animate(frames, { fill: 'both', ...opts }) : null);
  // balayage d'un masque de pinceau : la translation est réécrite image par image (fiable partout, WebKit compris)
  function sweep(band, L, dur, delay) {
    const from = 0, to = L.w + 40; // la bande couvre [-w-60, 0] au départ, [-20, w+40] à la fin
    band.setAttribute('transform', `translate(${from} 0)`);
    const t0 = performance.now() + delay;
    const step = (now) => {
      const p = BB.clamp((now - t0) / dur);
      band.setAttribute('transform', `translate(${BB.f(from + (to - from) * BB.ease.inOutCubic(p))} 0)`);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // le reflet : même principe (une translation dans le repère du volcan)
  function glide(el, L, dur, delay) {
    const t0 = performance.now() + delay;
    const step = (now) => {
      const p = BB.clamp((now - t0) / dur);
      el.setAttribute('transform', `translate(${BB.f((L.w + 280) * BB.ease.inOutSine(p))} 0) skewX(-18)`);
      el.setAttribute('opacity', String(Math.sin(Math.PI * p).toFixed(3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // la lumière qui traverse l'écusson (repère de l'écusson 400 × 400)
  function sheen(el, dur, delay) {
    const t0 = performance.now() + delay;
    const step = (now) => {
      const p = BB.clamp((now - t0) / dur);
      el.setAttribute('transform', `translate(${BB.f(660 * BB.ease.inOutSine(p))} 0) skewX(-20)`);
      el.setAttribute('opacity', String(Math.sin(Math.PI * p).toFixed(3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // tout le récit ; renvoie sa durée (ms). fast : mouvement réduit (tout est en place d'un coup)
  function play(P, fast) {
    const box = (el, origin) => { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origin; };
    if (fast) {
      sweep(P.revGreen, P.L, 1, 0);
      sweep(P.revWhite, P.L, 1, 0);
      return 900;
    }
    // 1. l'écusson descend et se pose : un léger tassement, sans rebond de dessin animé
    box(P.disc, '50% 100%');
    anim(P.disc, [
      { transform: 'translateY(-34px) scale(0.94)', opacity: 0 },
      { transform: 'translateY(0) scale(1.012, 0.988)', opacity: 1, offset: 0.72 },
      { transform: 'translateY(0) scale(1)', opacity: 1 },
    ], { duration: 760, easing: 'cubic-bezier(.22,.8,.26,1)' });
    box(P.shadow, '50% 50%');
    anim(P.shadow, [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.22,.8,.26,1)' });
    // 2. le pinceau : le vert, puis le contour blanc
    sweep(P.revGreen, P.L, 820, 420);
    sweep(P.revWhite, P.L, 700, 1000);
    // 3. les lettres s'impriment une à une
    const t3 = 1150, pas = 42;
    P.letters.forEach((l, i) => {
      box(l.g, '50% 80%');
      anim(l.g, [
        { transform: 'translateY(-7px) scale(1.12)', opacity: 0 },
        { transform: 'translateY(0) scale(0.97)', opacity: 1, offset: 0.65 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ], { duration: 360, delay: t3 + i * pas + (i >= 7 ? 90 : 0), easing: 'cubic-bezier(.3,.7,.3,1)' });
    });
    const t4 = t3 + (P.letters.length - 1) * pas + 90 + 360;
    // 4. la lumière : le reflet sur le vert, et le balayage sur tout l'écusson
    glide(P.glint, P.L, 800, t4 - 200);
    sheen(P.sheen, 900, t4 - 120);
    return t4 + 760;
  }

  /* ---------- point d'entrée ---------- */
  BB.splash = function (onDone) {
    const el = document.getElementById('splash');
    const stage = document.getElementById('splash-stage');
    if (!el) { onDone && onDone(); return; }
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { params = new URLSearchParams(); }
    let seen = false;
    try { seen = sessionStorage.getItem('bb:intro') === '1'; } catch (e) { /* navigation privée */ }
    if ((seen && !params.has('intro')) || !BB.LOGO) { el.remove(); onDone && onDone(); return; }

    const font = FONTS.titre;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('bb:intro', '1'); } catch (e) { /* idem */ }
      el.classList.add('is-gone');
      setTimeout(() => el.remove(), 900);
      onDone && onDone();
    };
    // un toucher la passe
    el.addEventListener('click', finish);

    const ready = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load(`${font.weight} ${font.size}px '${font.family}'`), BB.wait(1800)])
      : BB.wait(300);
    ready.then(() => {
      if (finished) return;
      const P = build(stage, font);
      setTimeout(finish, play(P, BB.reduced));
    });
  };
})();
