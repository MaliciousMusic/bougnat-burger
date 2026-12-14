/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — réserver une table.
   Les jours proposés sont les jours d'ouverture ; les heures, celles de leur module actuel.
   MAQUETTE : la demande part au comptoir de démonstration (comptoir/) par BB.restoApi, dans ce même navigateur ;
   sa réponse (confirmée, refusée) revient ici en direct.
   PROD : la demande part au restaurant (back-office ou SMS), qui confirme au client par SMS.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

  const st = { day: null, service: 'midi', time: null, guests: 2 };

  function isToday(d) {
    const n = BB.parisNow();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  }
  function timeOk(d, t) {
    if (!isToday(d)) return true;
    const n = BB.parisNow();
    return toMin(t) > n.getHours() * 60 + n.getMinutes() + 30; // au moins 30 min à l'avance
  }

  // les heures de réservation d'un service, dans les horaires de ce jour-là (réglables au comptoir)
  const toM = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const dansService = (d, t) => BB.servicesDu(d).some(([a, b]) => toM(t) >= toM(a) && toM(t) <= toM(b) - 30);
  // les couverts qui restent pour ce service (la capacité est réglée au comptoir ; 0 = sans limite)
  const place = (d, svc) => {
    const max = (BB.INFO.couvertsMax || {})[svc] || 0;
    if (!max || !BB.restoApi) return Infinity;
    return max - BB.restoApi.reglages.couvertsPris(BB.restoApi.jourDe(d), svc);
  };
  function renderDays() {
    const box = $('#resa-days');
    if (!box) return;
    // deux semaines complètes à partir d'aujourd'hui : chaque jour du calendrier, les jours fermés grisés ;
    // aujourd'hui n'est proposé que s'il reste une heure possible
    const n = BB.parisNow();
    const days = Array.from({ length: 14 }, (_, k) => new Date(n.getFullYear(), n.getMonth(), n.getDate() + k));
    // (les fermetures exceptionnelles du comptoir comprises : BB.servicesDu)
    const svcOk = (d, svc) => BB.servicesDu(d).some((x) => x[2] === svc) && place(d, svc) >= 1 && BB.INFO.tableSlots[svc].some((t) => dansService(d, t) && (!isToday(d) || timeOk(d, t)));
    const ouvert = (d) => svcOk(d, 'midi') || svcOk(d, 'soir');
    const usable = days.filter(ouvert);
    if (!st.day || !usable.some((d) => d.toDateString() === st.day.toDateString())) st.day = usable[0];
    box.innerHTML = '';
    days.forEach((d) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'day';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(d.toDateString() === st.day.toDateString()));
      b.setAttribute('data-sfx', 'key');
      const ferme = !ouvert(d);
      b.disabled = ferme;
      // une case de calendrier : le jour en abrégé et son numéro ; aujourd'hui, un point ; fermé, grisé
      if (isToday(d)) b.classList.add('auj');
      b.setAttribute('aria-label', (isToday(d) ? BB.t('today') + ', ' : '') + BB.fmtJour(d, true) + (ferme ? ' · ' + BB.t('weekClosed') : ''));
      b.innerHTML = `<small>${esc(BB.t('daysShort')[d.getDay()].replace(/\.$/, ''))}</small><b>${d.getDate()}</b>`;
      b.addEventListener('click', () => { st.day = d; st.time = null; renderDays(); renderTimes(); });
      box.appendChild(b);
    });
  }

  function renderTimes() {
    const box = $('#resa-times');
    if (!box || !st.day) return;
    // service impossible aujourd'hui (déjà passé) : on bascule sur l'autre
    const ok = (svc) => BB.servicesDu(st.day).some((x) => x[2] === svc) && place(st.day, svc) >= st.guests && BB.INFO.tableSlots[svc].some((t) => dansService(st.day, t) && timeOk(st.day, t));
    if (!ok(st.service)) st.service = st.service === 'midi' ? 'soir' : 'midi';
    document.querySelectorAll('#resa-service [data-service]').forEach((b) => {
      b.setAttribute('aria-checked', String(b.dataset.service === st.service));
      b.disabled = !ok(b.dataset.service);
    });
    box.innerHTML = '';
    BB.INFO.tableSlots[st.service].forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'time';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(st.time === t));
      b.setAttribute('data-sfx', 'key');
      b.disabled = !timeOk(st.day, t) || !dansService(st.day, t) || place(st.day, st.service) < st.guests;
      b.textContent = BB.fmtTime(t);
      b.addEventListener('click', () => { st.time = t; renderTimes(); });
      box.appendChild(b);
    });
    recap();
  }

  /* la barre du bas : ce qu'on s'apprête à demander, mis à jour à chaque choix */
  function recap() {
    const el = $('#resa-recap');
    if (!el || !st.day) return;
    const jour = isToday(st.day) ? BB.t('today') : BB.fmtJour(st.day, true);
    el.innerHTML = `<b>${esc(jour)}${st.time ? ' · ' + esc(BB.fmtTime(st.time)) : ''}</b><span>${esc(st.time ? guestsLabel(st.guests) : BB.t('pickTime'))}</span>`;
    el.classList.toggle('a-choisir', !st.time);
    const nb = $('#resa-guests-txt');
    if (nb) nb.textContent = guestsLabel(st.guests);
  }

  /* à partir de 10 couverts (BB.INFO.groupFrom), la demande en ligne laisse place à un bouton d'appel */
  let enGroupe = false;
  function groupe(force) {
    const g = st.guests >= (BB.INFO.groupFrom || 10);
    if (g === enGroupe && !force) return;
    enGroupe = g;
    $('#resa-form').classList.toggle('groupe', g);
    const box = $('#resa-groupe');
    box.innerHTML = g ? `<p>${esc(BB.t('groupe', { n: BB.INFO.groupFrom || 10 }))}</p>
      <a class="btn btn-main" href="tel:${esc(BB.INFO.phone)}" data-sfx="tap"><svg aria-hidden="true"><use href="#i-tel"/></svg><span>${esc(BB.t('groupeCall'))}</span><small>${esc(BB.t('telAffiche'))}</small></a>` : '';
    if (g && !force) BB.sfx && BB.sfx.play('ding');
  }
  function guestsLabel(n) { return n === 1 ? BB.t('guest1') : BB.t('guests', { n }); }

  /* la réponse du restaurant, en direct */
  const STATUT_CLE = { demande: 'resaDemande', confirmee: 'resaConfirmee', venue: 'resaVenue', refusee: 'resaRefusee', annulee: 'resaAnnulee', absente: 'resaAnnulee' };
  let suivie = null;
  function majStatut(son) {
    const el = $('#resa-statut');
    if (!el || !suivie || !BB.restoApi) return;
    BB.restoApi.resas.get(suivie).then((r) => {
      if (!r) return;
      const avant = el.dataset.statut;
      el.dataset.statut = r.statut;
      el.querySelector('span').textContent = BB.t(STATUT_CLE[r.statut]);
      if (son && avant !== r.statut && r.statut === 'confirmee') BB.sfx.play('ding');
    });
  }

  async function submit(e) {
    if (enGroupe) { e && e.preventDefault(); return; }
    e.preventDefault();
    const name = $('#resa-name'), phone = $('#resa-phone');
    [name, phone].forEach((f) => f.setAttribute('aria-invalid', 'false'));
    let bad = null;
    if (!st.time) bad = BB.t('pickTime');
    if (phone.value.replace(/\D/g, '').length < 10) { phone.setAttribute('aria-invalid', 'true'); bad = bad || BB.t('needPhone'); }
    if (!name.value.trim()) { name.setAttribute('aria-invalid', 'true'); bad = BB.t('needName'); }
    if (bad) { BB.sfx.play('nope'); BB.toast(bad); return; }
    const d = st.day;
    const dayTxt = isToday(d) ? BB.t('today') : BB.fmtJour(d, true);
    // la demande part au restaurant (MAQUETTE : le comptoir de ce navigateur)
    suivie = null;
    if (BB.restoApi) {
      const r = await BB.restoApi.resas.creer({ nom: name.value.trim(), tel: phone.value, jour: BB.restoApi.jourDe(d), heure: st.time, couverts: st.guests, note: ($('#resa-note') || { value: '' }).value.trim() });
      if (BB.restoApi.stats) BB.restoApi.stats.compter('resa'); // (anonyme)
      suivie = r.id;
    }
    const done = $('#resa-done');
    done.innerHTML = `<div class="ticket"><svg class="ticket-stamp" aria-hidden="true"><use href="#tampon"/></svg>
        <h3>${esc(BB.t('resaSent'))}</h3>
        <p class="num">${esc(BB.fmtTime(st.time))}</p>
        <p><b>${esc(name.value.trim())}</b></p>
        <p>${esc(BB.t('resaText', { g: guestsLabel(st.guests), d: dayTxt, t: BB.fmtTime(st.time), p: phone.value.trim() }))}</p>
        ${suivie ? `<p class="co-statut" id="resa-statut" data-statut="demande" aria-live="polite"><i aria-hidden="true"></i><span>${esc(BB.t('resaDemande'))}</span></p>` : ''}
        <p class="fine">${esc(BB.t('resaDemo'))}</p>
        <p style="margin-top:14px"><button class="btn btn-ghost" type="button" id="resa-again" data-sfx="tap">${esc(BB.t('resaAgain'))}</button></p>
      </div>`;
    done.hidden = false;
    $('#resa-form').hidden = true;
    BB.sfx.play('ding');
    BB.vibrate(30);
    $('#resa-again').addEventListener('click', () => {
      done.hidden = true;
      $('#resa-form').hidden = false;
      st.time = null;
      renderTimes();
    });
  }

  BB.resa = {
    init() {
      if (!$('#resa-form')) return;
      renderDays();
      renderTimes();
      $('#resa-service').addEventListener('click', (e) => {
        const b = e.target.closest('[data-service]');
        if (!b || b.disabled) return;
        st.service = b.dataset.service;
        st.time = null;
        renderTimes();
      });
      $('#resa-guests').addEventListener('click', (e) => {
        const b = e.target.closest('[data-step]');
        if (!b) return;
        st.guests = BB.clamp(st.guests + Number(b.dataset.step), 1, BB.INFO.maxGuests);
        $('#resa-count').textContent = String(st.guests);
        groupe();
        recap();
      });
      $('#resa-form').addEventListener('submit', submit);
      BB.on('lang', () => { renderDays(); renderTimes(); groupe(true); majStatut(false); });
      // une fermeture exceptionnelle posée au comptoir : les jours et les services suivent
      if (BB.restoApi) BB.restoApi.reglages.onChange(() => { renderDays(); renderTimes(); });
      recap();
      if (BB.restoApi) BB.restoApi.resas.onChange(() => majStatut(true));
      setInterval(() => { renderDays(); renderTimes(); }, 60000);
    },
  };
})();
