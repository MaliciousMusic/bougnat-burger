/* ==========================================================================
   Bougnat Burger — l'impression risographique du film et du bougnat de la carte de fidélité.
   Direction choisie le 10 novembre 2026 (lab/styles/, « Risographie trois encres ») : trois encres Riso réelles
   (Federal Blue, Kelly Green, Orange) sur papier crème, trames visibles, repérage qui saute à chaque tirage,
   manques d'encre et grain du papier.

   Technique : un seul filtre SVG posé sur le calque du film (CSS filter: url(#…)), qui refait la chaîne de
   tools/styles/riso.py en temps réel :
     1. densité optique de chaque canal par rapport au papier (feComponentTransfer, tables) ;
     2. séparation en trois densités d'encre (feColorMatrix : l'inverse de la matrice des encres) ;
     3. trame AM à trois angles rationnels (feImage d'une tuile périodique, une trame par canal) comparée à la
        densité (feComposite arithmétique) ; manques et inégalités d'encre (tuile de bruit, produit) ;
     4. chaque encre teinte le papier (feColorMatrix), décalée de son repérage (feOffset), et les trois se
        multiplient sur le papier (feBlend multiply, tuile de papier).
   Les tuiles sont dessinées une fois dans une toile (data: PNG, permis par la CSP img-src data:).
   Le repérage change à chaque « tirage » (BB.Riso.tirage) : appelé par le film à chaque image de sa cadence.

   API : BB.Riso.filtre(id, { maille, gain, clair, durete, alpha }) → <svg> à insérer dans la page (contient le <filter id>) ;
         BB.Riso.filtreEl(id, opts) → le <filter> seul (pour les <defs> d'un SVG) ; alpha : garde la silhouette ;
         BB.Riso.tirage(svgDuFiltre, graine) → nouveau repérage ; BB.Riso.ENCRES, BB.Riso.PAPIER.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  if (BB.Riso) return;
  const NS = 'http://www.w3.org/2000/svg';

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const PAPIER = hex('#F3EDE0');
  // ordre des canaux du filtre : R = orange, G = vert, B = bleu (le bleu passe en dernier au tambour)
  const ENCRES = { orange: hex('#FF6C2F'), vert: hex('#67B346'), bleu: hex('#3D5588') };
  const ORDRE = ['orange', 'vert', 'bleu'];
  const ODMAX = 3.2;
  const od = (c) => -Math.log(Math.max(c, 0.03));

  // la matrice des encres (3 × 3 : canal × encre) et son inverse
  function inverse(m) {
    const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
      [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
      [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
  }
  const M = [0, 1, 2].map((canal) => ORDRE.map((k) => od(ENCRES[k][canal]) - od(1)));
  const MI = inverse(M); // densités = MI · OD

  // trames : vecteurs entiers (a, b) → angle atan(b/a), maille √(a²+b²) px ; tuile commune T (périodique pour les trois)
  const TRAMES = {
    film: { T: 102, v: [[3, 3], [1, 4], [4, 1]] },  // 45°, 76°, 14° ; maille ≈ 4,2 px
    fin: { T: 20, v: [[2, 2], [1, 3], [3, 1]] },     // maille ≈ 3 px (petits sujets)
  };
  const RES = 3; // pixels de tuile par pixel CSS

  function toile(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    const im = x.createImageData(w, h);
    fn(im.data, w, h);
    x.putImageData(im, 0, 0);
    return c.toDataURL('image/png');
  }
  // une tuile de trame : chaque canal porte (1 − spot) de sa trame (le filtre compare densité + (1 − spot) − 1)
  function tuileTrame(cfg) {
    const n = cfg.T * RES;
    return toile(n, n, (d) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = (x + 0.5) / RES, Y = (y + 0.5) / RES, o = (y * n + x) * 4;
        for (let k = 0; k < 3; k++) {
          const [a, b] = cfg.v[k], q = a * a + b * b;
          const u = (X * a + Y * b) / q, v = (-X * b + Y * a) / q;
          const spot = 0.5 - 0.25 * (Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v));
          d[o + k] = Math.round((1 - spot) * 255);
        }
        d[o + 3] = 255;
      }
    });
  }
  // bruit lisse périodique (somme de quelques ondes entières) : l'encre inégale ; et de petits trous
  function hasard(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function tuileEncre(T) {
    const n = T * 2, r = hasard(17);
    const ondes = [0, 1, 2].map(() => Array.from({ length: 6 }, () => [1 + Math.floor(r() * 5), Math.floor(r() * 5) - 2, r() * 6.3, 0.3 + r() * 0.7]));
    const trous = [0, 1, 2].map(() => Array.from({ length: n * n }, () => r()));
    return toile(n, n, (d) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const o = (y * n + x) * 4;
        for (let k = 0; k < 3; k++) {
          let s = 0, tot = 0;
          ondes[k].forEach(([fx, fy, ph, a]) => { s += a * Math.sin(2 * Math.PI * (fx * x + fy * y) / n + ph); tot += a; });
          let v = 0.9 + 0.1 * (s / tot);                    // 0,8 … 1 : l'encre plus ou moins chargée
          if (trous[k][y * n + x] > 0.985) v *= 0.35;         // un trou dans l'aplat
          d[o + k] = Math.round(Math.min(1, v) * 255);
        }
        d[o + 3] = 255;
      }
    });
  }
  function tuilePapier(T) {
    const n = T * 2, r = hasard(5);
    return toile(n, n, (d) => {
      for (let i = 0; i < n * n; i++) {
        const g = 1 + (r() - 0.5) * 0.06 - (r() > 0.996 ? 0.08 : 0); // grain fin et fibres sombres
        for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(Math.min(1, PAPIER[k] * g) * 255);
        d[i * 4 + 3] = 255;
      }
    });
  }

  const cache = {};
  function filtre(id, opts = {}) {
    const cfg = TRAMES[opts.maille || 'film'];
    const T = cfg.T, K = opts.durete || 6, G = opts.gain || 1.35, L = opts.clair || 1;
    const tr = cache[opts.maille || 'film'] || (cache[opts.maille || 'film'] = tuileTrame(cfg));
    const enc = cache.encre || (cache.encre = tuileEncre(64));
    const pap = cache.papier || (cache.papier = tuilePapier(64));
    // 1. densité optique normalisée, avec un léger éclaircissement (le noir pur ne bouche pas toute la trame)
    const table = (canal) => Array.from({ length: 33 }, (_, i) => {
      const c = 1 - (1 - (0.06 + 0.94 * (i / 32))) * L; // (L < 1 : l'image est éclaircie avant séparation)
      return Math.max(0, Math.min(1, (od(c) - od(PAPIER[canal])) / ODMAX)).toFixed(4);
    }).join(' ');
    // 2. séparation : densité de l'encre k = ODMAX · Σ MI[k][canal] · OD[canal]
    // (gain G : les couleurs du film sont plus claires que celles d'une affiche ; l'imprimeur charge l'encre)
    const sep = [0, 1, 2].map((k) => `${(G * ODMAX * MI[k][0]).toFixed(4)} ${(G * ODMAX * MI[k][1]).toFixed(4)} ${(G * ODMAX * MI[k][2]).toFixed(4)} 0 0`).join(' ');
    // 4. une encre : canal k → papier teinté 1 − cov · (1 − encre)
    const teinte = (k) => {
      const e = ENCRES[ORDRE[k]], row = (c) => [0, 1, 2].map((j) => (j === k ? (-(1 - e[c])).toFixed(4) : '0')).join(' ') + ' 0 1';
      return `${row(0)} ${row(1)} ${row(2)} 0 0 0 0 1`;
    };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="1" height="1" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feComponentTransfer in="SourceGraphic" result="od">
        <feFuncR type="table" tableValues="${table(0)}"/><feFuncG type="table" tableValues="${table(1)}"/><feFuncB type="table" tableValues="${table(2)}"/><feFuncA type="linear" slope="0" intercept="1"/>
      </feComponentTransfer>
      <feColorMatrix in="od" type="matrix" values="${sep} 0 0 0 0 1" result="dens"/>
      <feImage href="${tr}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="tr0"/>
      <feTile in="tr0" result="trame"/>
      <feComposite in="dens" in2="trame" operator="arithmetic" k1="0" k2="${K}" k3="${K}" k4="${(0.5 - K).toFixed(2)}" result="cov0"/>
      <feImage href="${enc}" x="0" y="0" width="64" height="64" preserveAspectRatio="none" result="en0"/>
      <feTile in="en0" result="encre"/>
      <feComposite in="cov0" in2="encre" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="cov"/>
      ${[0, 1, 2].map((k) => `<feColorMatrix in="cov" type="matrix" values="${teinte(k)}" result="i${k}a"/>
      <feOffset in="i${k}a" dx="0" dy="0" result="i${k}" data-encre="${k}"/>`).join('\n      ')}
      <feImage href="${pap}" x="0" y="0" width="64" height="64" preserveAspectRatio="none" result="pa0"/>
      <feTile in="pa0" result="papier"/>
      <feBlend in="i0" in2="papier" mode="multiply" result="m0"/>
      <feBlend in="i1" in2="m0" mode="multiply" result="m1"/>
      <feBlend in="i2" in2="m1" mode="multiply" result="m2"/>
      ${opts.alpha ? '<feComposite in="m2" in2="SourceAlpha" operator="in"/>' : ''}
    </filter>`;
    return svg;
  }
  // le <filter> seul, à poser dans les <defs> d'un SVG existant (la bande de la carte de fidélité)
  function filtreEl(id, opts) { return filtre(id, opts).firstElementChild; }

  // un nouveau tirage : chaque encre se pose un peu ailleurs (le bleu, passé en dernier, bouge moins)
  function tirage(svg, graine, ampl = 1) {
    const r = hasard(graine * 7919 + 13);
    const g = () => { const v = (r() + r() + r() - 1.5) * 1.6; return Math.max(-2.4, Math.min(2.4, v)); };
    svg.querySelectorAll('feOffset[data-encre]').forEach((o) => {
      const k = +o.getAttribute('data-encre'), a = (k === 2 ? 0.4 : 1) * ampl;
      o.setAttribute('dx', (g() * a).toFixed(2));
      o.setAttribute('dy', (g() * a).toFixed(2));
    });
  }

  BB.Riso = { filtre, filtreEl, tirage, ENCRES, PAPIER, ORDRE };
})();
