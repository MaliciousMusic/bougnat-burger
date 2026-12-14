/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — le sac, le retrait au comptoir (click & collect) et la livraison.
   MAQUETTE : le panier vit dans le téléphone, le paiement est simulé ; la commande part au comptoir de
   démonstration (comptoir/) par BB.restoApi, qui la garde dans ce navigateur, et son état revient ici en direct.
   PROD : une fonction serveur /api/checkout crée la session de paiement (Stripe) avec des prix
   recalculés côté serveur ; la commande part en cuisine (tablette / imprimante) et par SMS.
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

  let cart = BB.store.get('cart', []);
  if (!Array.isArray(cart)) cart = [];
  // le sac relu du téléphone n'est jamais cru sur parole : plat connu et à emporter, prix recalculé, quantité de 1 à 20
  // (PROD : le serveur refait le même contrôle)
  function nettoyer() {
    const avant = JSON.stringify(cart);
    cart = cart.filter((l) => l && typeof l === 'object').map((l) => {
      const it = BB.menuItem && BB.menuItem(l.base);
      const v = it && l.variant && it.variants ? it.variants.find((x) => x.id === l.variant) : null;
      const unit = it && BB.prixLigne ? BB.prixLigne(l) : null;
      const qty = Math.round(Number(l.qty));
      if (!it || unit == null || !(unit > 0) || !Number.isFinite(qty) || (BB.aEmporter && !BB.aEmporter(it, v))) return null;
      return { id: String(l.id), base: it.id, variant: v ? v.id : null, name: String(l.name || ''), double: !!l.double, veggie: !!l.veggie, sansGluten: !!l.sansGluten, steakSeul: !!l.steakSeul, unit, qty: BB.clamp(qty, 1, 20) };
    }).filter(Boolean);
    if (JSON.stringify(cart) !== avant) BB.store.set('cart', cart);
  }
  let slot = null;
  const save = () => { BB.store.set('cart', cart); BB.emit('cart', cart); };
  const count = () => cart.reduce((a, l) => a + l.qty, 0);
  const total = () => cart.reduce((a, l) => a + l.qty * l.unit, 0);

  /* nom d'une ligne dans la langue courante */
  const varianteDe = (it, l) => (l.variant && it.variants ? it.variants.find((v) => v.id === l.variant) : null);
  function lineName(l) {
    const it = BB.menuItem && BB.menuItem(l.base);
    if (!it) return l.name;
    const v = varianteDe(it, l);
    if (v) return BB.tr(v.name);
    return (it.cat === 'burgers' && !l.double ? BB.t('ti') + ' ' : '') + BB.tr(it.name);
  }
  function lineOption(l) {
    const it = BB.menuItem && BB.menuItem(l.base);
    if (!it) return l.option || '';
    const v = varianteDe(it, l);
    if (v) return v.desc ? BB.tr(v.desc) : BB.tr(it.name);
    if (l.steakSeul) return BB.t('petiotSteak');
    const p = [];
    if (it.cat === 'burgers' && l.double) p.push(BB.t('double'));
    if (it.veggie || it.burger) p.push(l.veggie ? BB.t('galette') : BB.t('steak'));
    if (l.sansGluten) p.push(BB.t('sansGluten'));
    return p.join(' · ');
  }

  /* la ligne telle que la cuisine la lit : toujours en français, quelle que soit la langue du client */
  function ligneCuisine(l) {
    const it = BB.menuItem && BB.menuItem(l.base);
    if (!it) return { qty: l.qty, nom: l.name, option: '', unit: l.unit };
    const v = varianteDe(it, l);
    if (v) return { qty: l.qty, nom: v.name.fr, option: '', unit: l.unit };
    if (l.steakSeul) return { qty: l.qty, nom: it.name.fr, option: 'steak haché seul', unit: l.unit };
    const p = [];
    if (it.cat === 'burgers' && l.double) p.push('double');
    if (it.veggie || it.burger) p.push(l.veggie ? 'galette' : 'steak');
    // la version végétarienne : la cuisine retire la viande de la recette
    const viandes = l.veggie && it.ings ? it.ings.filter((k) => BB.VIANDES.includes(k)) : [];
    if (viandes.length) p.push('VÉGÉ : sans ' + viandes.map((k) => BB.ING[k].fr).join(' ni '));
    if (l.sansGluten) p.push('SANS GLUTEN (galettes à la place du pain)');
    return { qty: l.qty, nom: (it.cat === 'burgers' && !l.double ? 'Ti ' : '') + it.name.fr, option: p.join(' · '), unit: l.unit };
  }
  // une ligne du sac qui ne peut plus partir : épuisée depuis (le comptoir l'a marquée « épuisé aujourd'hui »),
  // ou passée « sur place seulement » depuis qu'elle est dans le sac (le sac est gardé d'une visite à l'autre)
  function epuisee(l) {
    const it = BB.menuItem && BB.menuItem(l.base);
    if (!it) return false;
    const v = varianteDe(it, l);
    return !!(it._epuise || (v && v._epuise) || !BB.aEmporter(it, v));
  }

  /* ---------- la pause des commandes en ligne (décidée au comptoir quand la cuisine déborde) ----------
     et la cuisine pleine : 4 commandes à emporter en cours (nouvelles ou en cuisine), la suivante passe par le téléphone */
  const pause = () => (BB.restoApi ? BB.restoApi.reglages.pause() : null);
  let enCours = 0;
  const complet = () => enCours >= BB.INFO.emporter.maxEnCours; // (réglable au comptoir : lu à chaque fois)
  // MAQUETTE : compté dans ce navigateur ; PROD : GET /api/commandes/en-cours (le nombre seulement) et le serveur refuse au-delà
  function compter() {
    if (!BB.restoApi) return Promise.resolve(enCours);
    return BB.restoApi.commandes.liste().then((l) => {
      enCours = l.filter((c) => c.statut === 'nouvelle' || c.statut === 'cuisine').length;
      majPause();
      return enCours;
    });
  }
  const t0 = (p) => (p.jusqua ? BB.t('pauseJusqua', { t: BB.fmtTime(p.jusqua.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false })) }) : BB.t('pauseService'));
  function majPause() {
    const box = $('#co-pause'), btn = $('#co-pay');
    if (!box || !btn) return;
    const p = pause(), plein = !p && complet();
    box.hidden = !p && !plein;
    btn.disabled = !!p || plein;
    if (p) box.innerHTML = `${esc(t0(p))} <a href="tel:${esc(BB.INFO.phone)}">${esc(BB.INFO.phoneLabel)}</a>`;
    else if (plein) box.innerHTML = `${esc(BB.t('cmdComplet', { n: enCours }))} <a href="tel:${esc(BB.INFO.phone)}">${esc(BB.INFO.phoneLabel)}</a>`;
  }

  /* ---------- l'état de la commande, en direct (il change au comptoir) ---------- */
  const STATUT_CLE = { nouvelle: 'cmdNouvelle', cuisine: 'cmdCuisine', prete: 'cmdPrete', retiree: 'cmdRetiree', annulee: 'cmdAnnulee' };
  let suivie = null;
  function majStatut(son) {
    const el = $('#co-statut');
    if (!el || !suivie || !BB.restoApi) return;
    BB.restoApi.commandes.get(suivie).then((c) => {
      if (!c) return;
      const avant = el.dataset.statut;
      el.dataset.statut = c.statut;
      el.querySelector('span').textContent = BB.t(STATUT_CLE[c.statut]);
      if (son && avant !== c.statut && c.statut === 'prete') { BB.sfx.play('ding'); BB.vibrate([60, 60, 60]); }
    });
  }

  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('is-on'), 2200);
  }
  BB.toast = toast;

  /* ---------- compteur du sac ---------- */
  function renderBadge(bump) {
    const n = count();
    const badge = $('#bag-count'), dot = $('#tab-dot');
    if (badge) {
      badge.hidden = n === 0;
      badge.textContent = String(n);
      if (bump && n) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
    }
    if (dot) dot.hidden = n === 0;
  }

  /* ---------- créneaux de retrait : services d'aujourd'hui, sinon du prochain jour ouvert ----------
     Une commande est prête 30 minutes après (BB.INFO.emporter.attente) ; pas de service du soir le vendredi ni le samedi. */
  const attente = () => BB.INFO.emporter.attente; // (réglable au comptoir)
  const soirFerme = (d) => BB.INFO.emporter.soirFerme.includes(d.getDay());
  function slots() {
    const now = BB.parisNow();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const days = BB.nextOpenDays(3, now);
    for (const d of days) {
      const isToday = d.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate()).toDateString();
      const out = [];
      BB.servicesDu(d).forEach(([a, b, svc]) => { // (fermetures exceptionnelles du comptoir comprises)
        if (svc === 'soir' && soirFerme(d)) return;
        let start = toMin(a) + attente();
        if (isToday) start = Math.max(start, Math.ceil((nowMin + attente()) / 15) * 15);
        for (let m = start; m <= toMin(b) - 15; m += 15) out.push({ t: hhmm(m), service: svc === 'midi' ? 'lunch' : 'dinner', date: d });
      });
      if (out.length) return { date: d, isToday, list: out };
    }
    return { date: null, isToday: false, list: [] };
  }
  function dayLabel(d) {
    const now = BB.parisNow();
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - d0) / 86400000);
    if (diff === 0) return BB.t('today');
    if (diff === 1) return BB.t('tomorrow');
    return BB.fmtJour(d);
  }

  function renderSlots() {
    const box = $('#slots');
    if (!box) return;
    const S = slots();
    box.innerHTML = '';
    if (!S.list.length) return;
    const legend = box.closest('fieldset').querySelector('legend');
    legend.textContent = S.isToday ? BB.t('pickupDay', { d: BB.t('today') }) : BB.t('pickupDay', { d: dayLabel(S.date) });
    const fine = (txt) => {
      const p = document.createElement('p');
      p.className = 'fine';
      p.style.margin = '0 2px 6px';
      p.style.width = '100%';
      p.textContent = txt;
      box.appendChild(p);
    };
    // aujourd'hui sans retrait : fermé, ou un vendredi / samedi soir (le restaurant est ouvert, mais pas pour l'emporter)
    const auj = BB.parisNow();
    const ouvertAuj = BB.servicesDu(auj).length > 0;
    if (!S.isToday) fine(ouvertAuj && soirFerme(auj) ? BB.t('cmdSoirFerme') : BB.t('closedToday', { d: dayLabel(S.date) }));
    else if (soirFerme(S.date)) fine(BB.t('cmdSoirFerme'));
    fine(BB.t('attente'));
    let lastSvc = null;
    S.list.forEach((s) => {
      if (s.service !== lastSvc) {
        lastSvc = s.service;
        const h = document.createElement('span');
        h.className = 'fine';
        h.style.cssText = 'width:100%;margin:4px 2px 0;font-weight:700';
        h.textContent = BB.t(s.service);
        box.appendChild(h);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(!!slot && slot.t === s.t && slot.date.toDateString() === s.date.toDateString()));
      b.setAttribute('data-sfx', 'key');
      b.textContent = BB.fmtTime(s.t);
      b.addEventListener('click', () => { slot = s; renderSlots(); });
      box.appendChild(b);
    });
  }

  /* ---------- le sac ---------- */
  function renderCart() {
    const list = $('#cart-list'), empty = $('#cart-empty'), co = $('#checkout');
    if (!list) return;
    list.innerHTML = '';
    const n = count();
    empty.hidden = n > 0;
    co.hidden = n === 0 || !$('#ticket').hidden;
    cart.forEach((l, i) => {
      const li = document.createElement('li');
      li.className = 'cart-line';
      const opt = lineOption(l);
      li.innerHTML = `<h4>${esc(lineName(l))}</h4>
        <div class="stepper" data-i="${i}">
          <button type="button" data-step="-1" aria-label="${esc(BB.t('removeOne'))}" data-sfx="down">${icon('i-moins')}</button>
          <output>${Number(l.qty) || 0}</output>
          <button type="button" data-step="1" aria-label="${esc(BB.t('addOne'))}" data-sfx="up">${icon('i-plus')}</button>
        </div>
        ${opt ? `<small>${esc(opt)}</small>` : ''}
        <span class="lt">${esc(BB.fmtPriceL(l.unit * l.qty))}</span>`;
      list.appendChild(li);
    });
    $('#co-total').textContent = BB.fmtPriceL(total());
    const alc = $('#co-alcool');
    if (alc) alc.hidden = !avecAlcool();
    const supp = $('#co-supp');
    if (supp) supp.textContent = BB.t('pasDeSupplement');
    if (n) { renderSlots(); compter(); }
    majPause();
    // téléphone : la pastille « Mon sac » en bas de l'espace de commande, qui descend jusqu'au sac
    const pill = $('#cmd-voir-sac');
    if (pill) {
      pill.hidden = n === 0 || !$('#ticket').hidden;
      $('#cmd-voir-n').textContent = String(n);
      $('#cmd-voir-total').textContent = BB.fmtPriceL(total());
      if (!pill.dataset.pret) { pill.dataset.pret = '1'; pill.addEventListener('click', () => { const sac = $('#cmd-sac'); if (sac) sac.scrollIntoView({ behavior: BB.reduced ? 'auto' : 'smooth', block: 'start' }); }); }
    }
  }

  // (une bière sans alcool ne compte pas)
  const avecAlcool = () => cart.some((l) => { const it = BB.menuItem && BB.menuItem(l.base); const v = it && varianteDe(it, l); return !!(it && it.alcool && !(v && v.alcool === false)); });
  function add(line) {
    if (BB.restoApi && BB.restoApi.stats && line && line.id) BB.restoApi.stats.compter('ajout', line.base || line.id); // (anonyme : un compte par plat et par jour)
    const found = cart.find((l) => l.id === line.id);
    if (found) found.qty = Math.min(20, found.qty + line.qty);
    else cart.push({ id: line.id, base: line.base, variant: line.variant || null, name: line.name, double: !!line.double, veggie: !!line.veggie, sansGluten: !!line.sansGluten, steakSeul: !!line.steakSeul, unit: line.unit, qty: line.qty });
    save();
    renderCart();
    renderBadge(true);
    toast(BB.t('added', { n: (line.qty > 1 ? line.qty + ' × ' : '') + line.name }));
  }

  /* ---------- paiement simulé et ticket ---------- */
  function validPhone(v) { return v.replace(/[^\d+]/g, '').replace(/^\+33/, '0').replace(/\D/g, '').length >= 10; }

  async function pay(e) {
    e.preventDefault();
    const name = $('#co-name'), phone = $('#co-phone'), note = $('#co-note');
    let bad = null;
    [name, phone].forEach((f) => f.setAttribute('aria-invalid', 'false'));
    if (!slot) bad = BB.t('needSlot');
    if (!validPhone(phone.value)) { phone.setAttribute('aria-invalid', 'true'); bad = bad || BB.t('needPhone'); }
    if (!name.value.trim()) { name.setAttribute('aria-invalid', 'true'); bad = BB.t('needName'); }
    const finie = cart.find(epuisee);
    if (finie) bad = BB.t('plusDispo', { n: lineName(finie) });
    if (pause()) { bad = null; majPause(); BB.sfx.play('nope'); toast(t0(pause())); return; }
    await compter(); // (la cuisine a pu se remplir pendant qu'on remplissait le sac)
    if (complet()) { BB.sfx.play('nope'); toast(BB.t('cmdComplet', { n: enCours })); return; }
    if (bad) { BB.sfx.play('nope'); toast(bad); return; }
    const btn = $('#co-pay');
    btn.disabled = true;
    const label = btn.querySelector('span');
    const keep = label.innerHTML;
    label.textContent = BB.t('paying');
    // PROD : fetch('/api/checkout', { method: 'POST', body: JSON.stringify({ cart, slot, name, phone }) }) → redirection Stripe
    await BB.wait(1100);
    label.innerHTML = keep;
    btn.disabled = false;
    // la commande part au comptoir (MAQUETTE : celui de ce navigateur ; PROD : le serveur, après le paiement)
    let num = 'B-' + String(100 + Math.floor(Math.random() * 900));
    if (BB.restoApi) {
      const cmd = await BB.restoApi.commandes.creer({
        nom: name.value.trim(), tel: phone.value, retrait: { jour: BB.restoApi.jourDe(slot.date), heure: slot.t },
        lignes: cart.map(ligneCuisine), note: note ? note.value.trim() : '', total: Math.round(total() * 100) / 100, alcool: avecAlcool(), lang: BB.lang,
      });
      num = cmd.id;
      suivie = cmd.id;
    }
    const lines = cart.map((l) => `<li><span>${Number(l.qty) || 0} × ${esc(lineName(l))}${lineOption(l) ? ` <small>(${esc(lineOption(l))})</small>` : ''}</span><b>${esc(BB.fmtPriceL(l.unit * l.qty))}</b></li>`).join('');
    const t = $('#ticket');
    t.innerHTML = `<svg class="ticket-stamp" aria-hidden="true"><use href="#tampon"/></svg><h3>${esc(BB.t('thanks', { n: name.value.trim() }))}</h3>
      <p>${esc(BB.t('orderNum'))}</p><p class="num">${esc(num)}</p>
      ${suivie ? `<p class="co-statut" id="co-statut" data-statut="nouvelle" aria-live="polite"><i aria-hidden="true"></i><span>${esc(BB.t('cmdNouvelle'))}</span></p>` : ''}
      <p><b>${esc(BB.t('pickupAt', { d: dayLabel(slot.date), t: BB.fmtTime(slot.t) }))}</b></p>
      ${note && note.value.trim() ? `<p class="note-cuisine"><b>${esc(BB.t('noteCuisine'))}</b> ${esc(note.value.trim())}</p>` : ''}
      <ul>${lines}<li><span>${esc(BB.t('co.total') || 'Total')}</span><b>${esc(BB.fmtPriceL(total()))}</b></li></ul>
      ${avecAlcool() ? `<p class="fine">${esc(BB.t('alcool'))}</p>` : ''}
      <p class="fine">${esc(BB.t('simulated'))}</p>
      <p style="margin-top:14px"><button class="btn btn-ghost" type="button" id="new-order" data-sfx="tap">${esc(BB.t('newOrder'))}</button></p>`;
    t.hidden = false;
    $('#checkout').hidden = true;
    $('#cart').hidden = true;
    BB.sfx.play('logo'); // le logo sonore : la commande est partie
    BB.vibrate(30);
    cart = [];
    slot = null;
    save();
    renderBadge(false);
    $('#new-order').addEventListener('click', () => {
      t.hidden = true;
      suivie = null;
      $('#cart').hidden = false;
      renderCart();
      location.hash = '#carte';
    });
  }

  /* ---------- livraison ---------- */
  function renderDelivery() {
    const box = $('#delivery');
    if (!box) return;
    const sub = { ubereats: BB.t('dlvUber'), deliveroo: BB.t('dlvDeliveroo'), raboule: BB.t('dlvBike') };
    const tint = { ubereats: '#3D2F24', deliveroo: '#4A3A2C', raboule: '#56731A' };
    box.innerHTML = BB.INFO.delivery.map((d) => `
      <a class="dlv" href="${esc(d.url)}" target="_blank" rel="noopener">
        <span class="dlv-mark" style="background:${tint[d.id] || '#2B1A10'}">${icon(d.bike ? 'i-velo' : 'i-sac')}</span>
        <span><b>${esc(d.name)}</b><small>${esc(sub[d.id] || '')}</small></span>
        <svg class="go" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </a>`).join('');
  }

  function initModes() {
    const seg = $('#cmd-seg');
    if (!seg) return;
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      seg.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      $('#mode-emporter').hidden = b.dataset.mode !== 'emporter';
      $('#mode-livraison').hidden = b.dataset.mode !== 'livraison';
    });
  }

  BB.shop = {
    add, count, total,
    init() {
      nettoyer();
      initModes();
      renderCart();
      renderBadge(false);
      renderDelivery();
      $('#cart-list').addEventListener('click', (e) => {
        const b = e.target.closest('[data-step]');
        if (!b) return;
        const i = Number(b.closest('.stepper').dataset.i);
        if (!cart[i]) return;
        cart[i].qty = Math.min(20, cart[i].qty + Number(b.dataset.step));
        if (cart[i].qty <= 0) { cart.splice(i, 1); toast(BB.t('removed')); }
        save();
        renderCart();
        renderBadge(false);
      });
      $('#checkout').addEventListener('submit', pay);
      BB.on('lang', () => { renderCart(); renderDelivery(); majStatut(false); });
      setInterval(() => { if (count()) renderSlots(); majPause(); }, 30000);
      if (BB.restoApi) {
        BB.restoApi.reglages.onChange(() => { majPause(); if (count()) renderSlots(); }); // (pause, fermetures exceptionnelles)
        BB.restoApi.commandes.onChange(() => { majStatut(true); if (count()) compter(); });
      }
    },
  };
})();
