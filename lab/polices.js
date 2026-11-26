/* Labo des polices : les candidates, le choix en direct, gardé dans l'adresse (#display=…&ui=…). */
(function () {
  'use strict';
  const DISPLAY = [
    { id: 'bagel', nom: 'Bagel Fat One', css: "'Bagel Fat One'", w: 400,
      note: 'Ronde et très grasse, « bubble » gourmande. Une seule graisse.' },
    { id: 'caprasimo', nom: 'Caprasimo', css: "'Caprasimo'", w: 400, actuelle: true,
      note: 'Esprit Cooper des années 70 : diner, bistrot, chaleureux. Très lisible en gros.' },
    { id: 'fraunces', nom: 'Fraunces Black', css: "'Fraunces'", w: 900, extra: "'SOFT' 100, 'WONK' 1, 'opsz' 96",
      note: 'Serif « old style » douce et un peu bancale : artisanal, terroir, épicerie fine.' },
    { id: 'young', nom: 'Young Serif', css: "'Young Serif'", w: 400,
      note: 'Serif vintage d\'enseigne, solide : boucherie, brasserie d\'antan.' },
    { id: 'lilita', nom: 'Lilita One', css: "'Lilita One'", w: 400,
      note: 'Grotesque grasse et ronde, joyeuse, plus nette que Bagel.' },
    { id: 'titan', nom: 'Titan One', css: "'Titan One'", w: 400,
      note: 'Très grasse et compacte, façon affiche de fête foraine.' },
    { id: 'bricolage', nom: 'Bricolage Grotesque', css: "'Bricolage Grotesque'", w: 800, extra: "'wdth' 80, 'opsz' 96",
      note: 'Grotesque à caractère, étroite et nerveuse : moderne, « branchée ».' },
  ];
  const UI = [
    { id: 'inter', nom: 'Inter', css: "'Inter'", note: 'La référence d\'interface. Neutre, très complète.' },
    { id: 'figtree', nom: 'Figtree', css: "'Figtree'", note: 'Géométrique douce, amicale, se marie bien aux rondes.' },
    { id: 'jakarta', nom: 'Plus Jakarta Sans', css: "'Plus Jakarta Sans'", note: 'Moderne et élégante, un peu plus de personnalité.' },
    { id: 'onest', nom: 'Onest', css: "'Onest'", note: 'Chaleureuse et très lisible en petit, accents soignés.' },
    { id: 'geist', nom: 'Geist', css: "'Geist'", actuelle: true, note: 'Nette et contemporaine, très « app ».' },
    { id: 'dmsans', nom: 'DM Sans', css: "'DM Sans'", note: 'Basse contraste, ronde, compacte : douce sur les écrans.' },
  ];
  const $ = (s) => document.querySelector(s);
  const etat = { display: 'caprasimo', ui: 'geist' };
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    if (DISPLAY.some((f) => f.id === h.get('display'))) etat.display = h.get('display');
    if (UI.some((f) => f.id === h.get('ui'))) etat.ui = h.get('ui');
  } catch (e) { /* adresse illisible : les polices actuelles */ }

  function bouton(f, groupe) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt';
    b.dataset.id = f.id;
    const ech = document.createElement('span');
    ech.className = 'ech';
    ech.textContent = groupe === 'display' ? 'Bougnat' : 'Aa 16,90 €';
    ech.style.fontFamily = f.css;
    if (groupe === 'display') { ech.style.fontWeight = f.w; if (f.extra) ech.style.fontVariationSettings = f.extra; } else ech.style.fontWeight = 600;
    const nom = document.createElement('span');
    nom.className = 'nom';
    nom.textContent = f.nom;
    if (f.actuelle) { const a = document.createElement('span'); a.className = 'act'; a.textContent = 'actuelle'; nom.appendChild(a); }
    const note = document.createElement('span');
    note.className = 'note';
    note.textContent = f.note;
    b.append(ech, nom, note);
    b.addEventListener('click', () => { etat[groupe] = f.id; appliquer(); });
    return b;
  }
  DISPLAY.forEach((f) => $('#opts-display').appendChild(bouton(f, 'display')));
  UI.forEach((f) => $('#opts-ui').appendChild(bouton(f, 'ui')));

  function appliquer() {
    const d = DISPLAY.find((f) => f.id === etat.display), u = UI.find((f) => f.id === etat.ui);
    const r = document.documentElement.style;
    r.setProperty('--f-display', d.css);
    r.setProperty('--w-display', d.w);
    r.setProperty('--display-extra', d.extra || 'normal');
    r.setProperty('--f-ui', u.css);
    document.querySelectorAll('#opts-display .opt').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === d.id)));
    document.querySelectorAll('#opts-ui .opt').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === u.id)));
    $('#resume').innerHTML = '';
    $('#resume').append('Choix : ', Object.assign(document.createElement('b'), { textContent: d.nom }), ' pour les titres + ', Object.assign(document.createElement('b'), { textContent: u.nom }), ' pour les textes');
    history.replaceState(null, '', '#display=' + d.id + '&ui=' + u.id);
  }
  appliquer();
})();
