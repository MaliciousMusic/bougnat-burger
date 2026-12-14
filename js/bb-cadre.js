/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* Jamais dans le cadre d'un autre site (anti-clickjacking). GitHub Pages n'envoie pas l'en-tête frame-ancestors
   (_headers ne sert qu'à Cloudflare ou Netlify) : la page se cache, puis prend toute la fenêtre si elle le peut.
   Chargé en premier, sans defer, dans le <head> de chaque page. */
(function () {
  var dedans;
  try { dedans = window.top !== window.self; } catch (e) { dedans = true; }
  if (!dedans) return;
  document.documentElement.style.setProperty('display', 'none', 'important');
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* cadre bloqué (sandbox) : la page reste cachée */ }
})();
