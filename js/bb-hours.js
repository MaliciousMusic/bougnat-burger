/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — l'ardoise des horaires (en haut de l'accueil).
   Pliée : l'état du moment écrit à la craie (« Ouvert · jusqu'à 22h », « Ce soir dès 18h30 »,
   « Fermé · ouvre mercredi à 11h30 »), calculé à l'heure de Paris et remis à jour chaque minute.
   Un tap la déplie : la semaine, le jour même souligné, le service en cours ondulé.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const $ = (s) => document.querySelector(s);
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

  /* Les services d'un jour donné : les horaires habituels, moins les fermetures exceptionnelles posées au comptoir
     (BB.restoApi.reglages.fermetures). → [[ouverture, fermeture, 'midi' | 'soir'], …] (se lit comme les horaires). */
  const svcDe = (a) => (toMin(a) < 16 * 60 ? 'midi' : 'soir');
  const isoDe = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const fermetures = () => (BB.restoApi && BB.restoApi.reglages.fermetures ? BB.restoApi.reglages.fermetures() : []);
  BB.fermetureDu = function (dt, svc) {
    const j = isoDe(dt);
    return fermetures().find((f) => f.du <= j && j <= f.au && (f.service === 'tout' || !svc || f.service === svc)) || null;
  };
  BB.servicesDu = function (dt) {
    const j = isoDe(dt), F = fermetures().filter((f) => f.du <= j && j <= f.au);
    return (BB.INFO.hours[dt.getDay()] || []).map(([a, b]) => [a, b, svcDe(a)]).filter(([, , svc]) => !F.some((f) => f.service === 'tout' || f.service === svc));
  };

  /* État du moment : { open, text, day, service } */
  function status(now = BB.parisNow()) {
    const d = now.getDay();
    const m = now.getHours() * 60 + now.getMinutes();
    const today = BB.servicesDu(now);
    const exceptAuj = !!BB.fermetureDu(now);
    for (const [a, b] of today) {
      if (m >= toMin(a) && m < toMin(b)) return { open: true, text: BB.t('openUntil', { t: BB.fmtTime(b) }), day: d, service: a };
    }
    const later = today.find(([a]) => toMin(a) > m);
    if (later) {
      const evening = toMin(later[0]) >= 17 * 60;
      const text = evening && today.some(([, b]) => toMin(b) <= m) // entre midi et soir
        ? BB.t('openTonight', { t: BB.fmtTime(later[0]) })
        : BB.t('closedOpensToday', { t: BB.fmtTime(later[0]) });
      return { open: false, text, day: d };
    }
    for (let k = 1; k <= 60; k++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), nd = dt.getDay();
      const S = BB.servicesDu(dt);
      if (S.length) {
        // au-delà d'une semaine (congés), la date en clair ; sinon le jour
        const dayLabel = k === 1 ? BB.t('tomorrow') : k < 7 ? (BB.t('daysOn') || BB.t('days'))[nd] : BB.fmtJour(dt);
        const cle = exceptAuj && BB.t('closedExceptOpens') !== 'closedExceptOpens' ? 'closedExceptOpens' : 'closedOpens';
        return { open: false, text: BB.t(cle, { d: dayLabel, t: BB.fmtTime(S[0][0]) }), day: d, next: nd, except: exceptAuj };
      }
    }
    return { open: false, text: '', day: d };
  }
  BB.hoursStatus = status;

  /* Prochains services (pour le retrait et la réservation) */
  BB.nextOpenDays = function (count, from = BB.parisNow()) {
    const out = [];
    for (let k = 0; out.length < count && k < 60; k++) {
      const dt = new Date(from.getFullYear(), from.getMonth(), from.getDate() + k);
      if (BB.servicesDu(dt).length) out.push(dt);
    }
    return out;
  };

  function renderWeek() {
    const ul = $('#week');
    if (!ul) return;
    const now = BB.parisNow();
    const st = status(now);
    const H = BB.INFO.hours;
    const order = [1, 2, 3, 4, 5, 6, 0]; // la semaine commence le lundi
    const nom = (d) => BB.t('days')[d];
    const maj = (t) => t.replace(/^./, (c) => c.toUpperCase());
    ul.innerHTML = '';
    // les jours ouverts, un par ligne
    order.filter((d) => (H[d] || []).length).forEach((d) => {
      const svc = H[d];
      const li = document.createElement('li');
      if (d === now.getDay()) li.classList.add('is-today');
      const b = document.createElement('b');
      b.textContent = maj(nom(d));
      li.appendChild(b);
      const span = document.createElement('span');
      span.className = 'svc';
      svc.forEach(([a, z]) => {
        const s = document.createElement('span');
        s.textContent = `${BB.fmtTime(a)}–${BB.fmtTime(z)}`;
        if (st.open && d === now.getDay() && st.service === a) s.classList.add('now');
        span.appendChild(s);
      });
      li.appendChild(span);
      ul.appendChild(li);
    });
    // les jours fermés, tous sur une ligne, en bas (dimanche, lundi, mardi)
    const fermes = [0, 1, 2, 3, 4, 5, 6].filter((d) => !(H[d] || []).length);
    if (fermes.length) {
      const li = document.createElement('li');
      li.className = 'closed week-fermes';
      if (fermes.includes(now.getDay())) li.classList.add('is-today');
      const b = document.createElement('b');
      b.textContent = maj(fermes.map(nom).join(BB.lang === 'zh' ? '、' : ', '));
      li.appendChild(b);
      const span = document.createElement('span');
      span.className = 'svc';
      span.textContent = BB.t('weekClosed');
      li.appendChild(span);
      ul.appendChild(li);
    }
    // les fermetures exceptionnelles des six semaines à venir, sous la semaine (posées au comptoir)
    const limite = isoDe(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 42));
    fermetures().filter((f) => f.du <= limite).forEach((f) => {
      const li = document.createElement('li');
      li.className = 'closed week-except';
      const jour = (iso) => { const [y, mo, da] = iso.split('-').map(Number); return BB.fmtJour(new Date(y, mo - 1, da), true); };
      const b = document.createElement('b');
      b.textContent = BB.t('exceptTitre') + (f.motif ? ' · ' + f.motif : '');
      li.appendChild(b);
      const span = document.createElement('span');
      span.className = 'svc';
      span.textContent = (f.du === f.au ? jour(f.du) : BB.t('exceptDu', { a: jour(f.du), b: jour(f.au) }))
        + (f.service === 'midi' ? ' · ' + BB.t('exceptMidi') : f.service === 'soir' ? ' · ' + BB.t('exceptSoir') : '');
      li.appendChild(span);
      ul.appendChild(li);
    });
  }

  function renderFace() {
    const st = status();
    const el = $('#ardoise-state');
    if (!el) return;
    el.innerHTML = '';
    const dot = document.createElement('i');
    dot.className = 'chalk-dot' + (st.open ? ' on' : '');
    el.appendChild(dot);
    // un mot, pour un bandeau net ; le détail (jusqu'à quand, quand ça rouvre) est lu par les lecteurs d'écran
    // et écrit en tête de la semaine dépliée
    el.appendChild(document.createTextNode(BB.t(st.open ? 'ouvert' : 'ferme')));
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = ' · ' + st.text;
    el.appendChild(sr);
    const wk = $('#ardoise-week');
    if (wk) {
      let now = $('#week-now');
      if (!now) { now = document.createElement('p'); now.id = 'week-now'; now.className = 'week-now'; wk.insertBefore(now, wk.querySelector('.week')); }
      now.textContent = st.text;
    }
  }

  BB.hours = {
    init() {
      const box = $('#ardoise'), face = $('#ardoise-face');
      if (!box) return;
      renderFace();
      renderWeek();
      face.addEventListener('click', () => {
        const open = !box.classList.contains('is-open');
        box.classList.toggle('is-open', open);
        face.setAttribute('aria-expanded', String(open));
        BB.sfx.play(open ? 'chalk' : 'close');
      });
      setInterval(() => { renderFace(); renderWeek(); }, 60000);
      BB.on('lang', () => { renderFace(); renderWeek(); });
      // une fermeture posée au comptoir (un autre onglet ; PROD : le serveur) : l'ardoise suit
      if (BB.restoApi) BB.restoApi.reglages.onChange(() => { renderFace(); renderWeek(); });
    },
  };
})();
