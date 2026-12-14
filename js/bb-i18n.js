/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — quatre langues, une seule page.
   · Le français est écrit dans le HTML (lisible par Google et les IA, même sans JS).
   · L'anglais est ici, clé par clé ; les plats portent leur français et leur anglais dans bb-data.js.
   · L'espagnol et le chinois (simplifié) sont dans js/i18n/bb-lang-es.js et bb-lang-zh.js (BB.addLang) :
     les textes de l'interface par clé, et un dictionnaire « texte français → traduction » pour les données.
   · Repli : la langue demandée, sinon l'anglais, sinon le français.
   · Choix de la langue : ?lang=… > choix mémorisé > langues du téléphone (navigator.languages), sinon l'anglais.
     Jamais d'après l'adresse IP (touriste sur le wifi d'un hôtel, VPN, robot de Google…).
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});

  const EN = {
    'splash.go': 'Come in',
    'splash.hint': 'It sounds better with the volume up.',
    'hours.more': 'opening hours',
    'hours.title': 'Opening hours',
    'film.alt': 'Short film: a bougnat skydives over the Chaîne des Puys volcanoes, but he grabbed the wrong bag: instead of a parachute, a meal flies out. He catches and eats the burger, the fries and the drink, crash-lands in a cloud of smoke, gets up unharmed and crunches one last fry.',
    'home.title1': 'The Auvergnat burger,',
    'home.title2': 'since 2012',
    'home.lede': 'Saint-Nectaire, Cantal and Bleu d\'Auvergne PDO cheeses, butcher-style French beef, artisan buns and homemade fries. At 10 boulevard Léon-Malfreyt, Clermont-Ferrand.',
    'quick': 'Quick actions',
    'quick.book': 'Book',
    'quick.order': 'Order',
    'quick.call': 'Call',
    'quick.route': 'Directions',
    'sig.title': 'House favourites',
    'rating.text': '2,039 Google reviews',
    'home.fine': 'Eat in, take away or delivered. Terrace when the sun is out.',
    'carte.title': 'The menu',
    'carte.lede': 'Every burger comes with homemade fries and salad. Butcher-style beef patty or potato rösti, your choice.',
    'carte.nav': 'Menu sections',
    'carte.fine': 'Prices include service. Allergies: ask the team, they will go through each dish with you.',
    'cmd.title': 'Order',
    'cmd.takeaway': 'Takeaway',
    'cmd.delivery': 'Delivery',
    'cart.empty': 'Your bag is empty.',
    'cart.browse': 'See the menu',
    'cart.hint': 'Tap a dish to add it to your bag.',
    'cmd.choix.note': 'To take away: burgers, wraps, canned drinks and beers. The rest of the menu is eat-in only.',
    'cmd.voirSac': 'My bag',
    'co.when': 'Pick up at the counter',
    'co.who': 'Name for the order',
    'co.name': 'First name',
    'co.phone': 'Phone',
    'co.note': 'Allergies or notes for the kitchen (optional)',
    'co.note.ph': 'E.g. nut allergy, no tomato…',
    'co.total': 'Total',
    'co.pay': 'Pay and order',
    'co.fine': 'Demo: payment is simulated, and the order only reaches the demo counter, in this same browser.',
    'resa.less': 'One guest fewer',
    'resa.more': 'One more guest',
    'co.alcool': 'Your order contains alcohol: no sale to under-18s, ID may be requested at pick-up. Please drink responsibly.',
    'del.lede': 'Delivery goes through these apps:',
    'resa.title': 'Book a table',
    'resa.lede': 'Tell us when and we\'ll keep a table for you. For 10 people or more, give us a call.',
    'resa.day': 'Which day?',
    'resa.service': 'Lunch or dinner?',
    'resa.lunch': 'Lunch',
    'resa.dinner': 'Dinner',
    'resa.guests': 'How many people?',
    'resa.who': 'Name for the booking',
    'resa.note': 'A note for the team (optional)',
    'resa.send': 'Request the table',
    'resa.fine': 'Demo: the request is not sent. For real, the restaurant confirms by text message.',
    'nous.kicker': 'Since 2 February 2012',
    'nous.title': 'A bougnat is someone from Auvergne who loves to feed you.',
    'nous.story1': 'In the 19th and 20th centuries, the “bougnats” were people from Auvergne who moved to Paris and ran wine-and-coal cafés: wine, firewood, coal, and a table for everyone.',
    'nous.story2': 'At Bougnat Burger we keep the spirit and change the menu: homemade burgers with the best of Auvergne. Everything else follows the same idea, from fries cut here to homemade desserts.',
    'terroir.title': 'What goes in the bun',
    'terroir.aop': 'Four Auvergne PDO cheeses',
    'terroir.aop.t': 'Farmhouse Saint-Nectaire, Cantal, Salers and Bleu d\'Auvergne.',
    'terroir.beef': 'French beef',
    'terroir.beef.t': 'Butcher-style beef patties and flank steak, French beef.',
    'terroir.fries': 'Homemade fries',
    'terroir.fries.t': 'With every burger, plus a house salad.',
    'terroir.beer': 'Local beers',
    'terroir.beer.t': 'Brasserie des Sagnes, Brasserie Desprat, Auvergne wines.',
    'avis.title': 'What guests say',
    'avis.count': '2,039 Google reviews',
    'avis.asof': 'as of 27 September 2026',
    'avis.fine': 'A selection of Google reviews, reproduced as written with their date, and not verified by the restaurant. All reviews, good and less good, can be read on Google. In production, they appear here live.',
    'avis.window': 'Google reviews',
    'nous.photos': 'Photos: Bougnat Burger',
    'avis.bar': 'Google reviews',
    'avis.open': 'Open the reviews on Google',
    'avis.read': 'Read the reviews',
    'avis.write': 'Leave a review',
    'infos.title': 'Find us',
    'infos.route': 'Directions',
    'foot.legal': 'Legal notice and privacy',
    'foot.demo': 'Demo version. Prices and details taken from the restaurant\'s menu, September 2026.',
    'brand.ville': 'Clermont-Ferrand',
    'carte.faq': 'Gluten-free, vegetarian, takeaway: frequently asked questions',
    'faq.title': 'Frequently asked questions',
    'faq.burger.q': 'Where to eat a good burger in Clermont-Ferrand?',
    'faq.burger.a': 'At Bougnat Burger, 10 boulevard Léon-Malfreyt, in the city centre near Place de Jaude: homemade burgers since 2012, with four Auvergne PDO cheeses (farmhouse Saint-Nectaire, Cantal, Salers, Bleu d\'Auvergne), butcher-style beef patties and homemade fries. Rated 4.6/5 on Google (2,039 reviews as of 27 September 2026).',
    'faq.dimanche.q': 'Is Bougnat Burger open on Sunday or Monday?',
    'faq.dimanche.a': 'No: it is closed on Sunday, Monday and Tuesday. It is open Wednesday to Saturday, 11:30 am–2 pm and 6:30 pm–10 pm (10:15 pm on Friday and Saturday).',
    'faq.enfant.q': 'Is there a kids\' menu?',
    'faq.enfant.a': 'Yes: Lo Petiot, for under-12s, €13.90: a small burger or a beef patty, with homemade fries and salad, then an ice cream and a cordial.',
    'faq.terrasse.q': 'Is there a terrace?',
    'faq.terrasse.a': 'Yes, in fine weather: you can eat on the terrace, on boulevard Léon-Malfreyt.',
    'faq.ou.q': 'Where is Bougnat Burger in Clermont-Ferrand?',
    'faq.ou.a': 'At 10 boulevard Léon-Malfreyt, 63000 Clermont-Ferrand, in the city centre: a few minutes\' walk from Place de Jaude (tram A, Jaude stop), close to the Jardin Lecoq park and the Bargoin museum.',
    'faq.horaires.q': 'When are you open? Saturday evenings too?',
    'faq.horaires.a': 'Wednesday to Saturday, lunch and dinner: 11:30 am to 2 pm, then 6:30 pm to 10 pm (10:15 pm on Friday and Saturday). Closed on Sunday, Monday and Tuesday.',
    'faq.emporter.q': 'Can I get a burger to take away?',
    'faq.emporter.a': 'Yes: burgers and wraps, as on the menu, plus canned soft drinks and bottled beers; grills, salads and the kids\' menu are eat-in only. An order is ready 30 minutes later. No takeaway on Friday and Saturday evenings; when 4 orders are already being prepared, please call <a href="tel:+33760120063">07 60 12 00 63</a>. Order in the <a href="#commander">Order</a> tab; for delivery, use Uber Eats, Deliveroo or Raboule.',
    'faq.gluten.q': 'Do you have gluten-free burgers?',
    'faq.gluten.a': 'Yes, every burger can be made gluten-free: it comes between two potato röstis instead of the bun. Our kitchen also handles bread, so traces remain possible.',
    'faq.veggie.q': 'What about vegetarians?',
    'faq.veggie.a': 'The Ti\' Vegetario: potato rösti, young Cantal PDO, tomato, homemade paprika-marinated peppers, salad, sour cream and chive sauce (€15.90, double €18.90). In the other burgers, a potato rösti can replace the beef patty: the Blue and the Rillac then have no meat at all; the others still have bacon or chorizo.',
    'faq.fromages.q': 'Which Auvergne cheeses, and which are raw-milk?',
    'faq.fromages.a': 'Four Auvergne PDO cheeses: farmhouse Saint-Nectaire, Cantal, Salers and Bleu d\'Auvergne, plus Carré d\'Aurillac and goat\'s cheese. Farmhouse Saint-Nectaire and Salers are raw-milk cheeses; the others are pasteurised. During pregnancy, the Blue, the Rillac, the Cabri and the Vegetario have neither raw milk nor cured meats: the “Pregnant” filter on the <a href="#carte">menu</a> shows them, and the team is happy to help if in doubt.',
    'faq.frites.q': 'Are the fries homemade?',
    'faq.frites.a': 'Yes: every burger comes with homemade fries and a salad. When eating in, you can also order an extra plate of homemade fries (€5.90).',
    'faq.bieres.q': 'Which Auvergne craft beers do you serve?',
    'faq.bieres.a': 'Brasserie des Sagnes, brewed in the Combrailles, on draught and in bottles, and Brasserie Desprat in bottles; for wine, Côtes d\'Auvergne (Boudes, Chateaugay, Corent) and Saint-Pourçain. Bottled beers can also be taken away.',
    'faq.prix.q': 'How much is a burger?',
    'faq.prix.a': 'From €15.90 (Ti\' Vegetario) to €21.90 (Ti\' Mefiano), homemade fries and salad included. Double: €5 more with a second beef patty, €3 more with a second rösti. The Lo Petiot kids\' menu, for under-12s: €13.90. Prices include service.',
    'faq.resa.q': 'How do I book a table?',
    'faq.resa.a': 'In the <a href="#reserver">Book</a> tab: the day, lunch or dinner, the time and the number of guests; the restaurant confirms by text message. For 10 people or more, call <a href="tel:+33760120063">07 60 12 00 63</a>.',
    'faq.fid.q': 'How does the loyalty card work?',
    'faq.fid.a': 'One point per person on every visit, by showing your QR code at the counter. Five gifts: a coffee at 3 points, a half pint at 6, a pint at 9, then two surprises at 12 and 15 points, coming soon. Create your card in the <a href="#fidelite">Rewards</a> tab.',
    'tab.home': 'Home',
    'tab.menu': 'Menu',
    'tab.order': 'Order',
    'tab.book': 'Book',
    'tab.us': 'About',
    'p.add': 'Add',
    'p.less': 'One fewer',
    'p.more': 'One more',
    'sound': 'Sound',
    'bag': 'My bag',
    'close': 'Close',
    'skip': 'Skip to content',
    'desk.title': 'The Auvergne burger<br>is best enjoyed on your phone.',
    'desk.note': 'Scan to open the app',
    'meta.title': 'Bougnat Burger · Auvergne burger restaurant in Clermont-Ferrand',
    'meta.desc': 'Homemade burger restaurant in Clermont-Ferrand, near Place de Jaude: Saint-Nectaire, Cantal and Bleu d\'Auvergne PDO cheeses, homemade fries, Auvergne craft beers. Wednesday to Saturday, lunch and dinner; eat in, take away, gluten-free or vegetarian.',
    'tab.loyalty': 'Rewards',
    'fid.kicker': 'The loyalty card',
    'fid.title': 'Heading for the Puy de Dôme',
    'fid.lede': 'One point per person, every visit. A coffee at 3 points, then a half pint, a pint and two surprises coming soon, each at the top of a volcano.',
    'fid.alt': 'Five volcanoes of the Chaîne des Puys, a gift at the top of each; the little bougnat walks from one summit to the next as the points add up.',
    'fid.step1': 'Create your card',
    'fid.step1.t': 'Your first name, surname and phone number: that\'s all.',
    'fid.step2': 'Show your QR code',
    'fid.step2.t': 'At the counter we scan it and count the people at your table: one point each.',
    'fid.step3': 'The bougnat climbs',
    'fid.step3.t': 'He walks from volcano to volcano. Each summit has its gift, to collect at the counter.',
    'fid.join': 'Create my card',
    'fid.prenom': 'First name',
    'fid.nom': 'Surname',
    'fid.accord': 'I agree that Bougnat Burger keeps my name and number for my loyalty card, and for nothing else (<a href="mentions-legales.html#fidelite">find out more</a>).',
    'fid.sms': 'I\'d also like Bougnat\'s offers and event nights by text (a few a month at most; STOP to opt out). Optional.',
    'fid.smsMembre': 'Get Bougnat\'s offers and event nights by text',
    'fid.create': 'Create my card',
    'fid.fine': 'Demo: the card stays on this phone. For real, it is saved at the restaurant and found again with your number.',
    'fid.show': 'Show this code at the counter: we scan it and add one point per person at the table.',
    'fid.gifts': 'Five volcanoes, five gifts',
    'fid.gifts.fine': 'Gifts are collected at the counter with your card. The list may change.',
    'fid.visits': 'My visits',
    'fid.demo': 'Demo: for real, it is the counter\'s scans that move the bougnat forward. To try it, simulate a visit:',
    'fid.delete': 'Delete my card',
    'filtres.btn': 'Allergens and pregnancy',
    'filtres.title': 'Allergies, pregnancy: tap what applies to you',
  };

  /* Textes produits par le JS (les deux langues ici) */
  const DYN = {
    fr: {
      days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
      daysShort: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
      months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
      today: 'aujourd\'hui', tomorrow: 'demain',
      openUntil: 'Ouvert · jusqu\'à {t}',
      openTonight: 'Ce soir dès {t}',
      closedOpens: 'Fermé · ouvre {d} à {t}',
      closedExceptOpens: 'Fermeture exceptionnelle · ouvre {d} à {t}',
      exceptTitre: 'Fermeture exceptionnelle',
      exceptDu: 'du {a} au {b}',
      exceptMidi: 'le midi',
      exceptSoir: 'le soir',
      closedOpensToday: 'Fermé · ouvre à {t}',
      weekClosed: 'fermé',
      weekDaysClosed: 'Dimanche, lundi, mardi',
      burgersNote: 'Chaque burger existe en « Ti\' » (un steak) ou en double : +5 € le second steak, +3 € la seconde galette. Le steak s\'échange contre une galette de pommes de terre ; sans gluten, des galettes remplacent le pain.',
      from: 'dès',
      withFries: 'frites maison', ti: 'Ti\'', double: 'Double', simpleLong: 'Ti\' · un steak', doubleLong: 'Double · deux steaks',
      steak: 'Steak haché', galette: 'Galette de pommes de terre', steakShort: 'Steak haché', galetteShort: 'Galette végé',
      photoAVenir: 'photo à venir',
      painShort: 'Pain artisanal', sansGlutenShort: 'Sans gluten', sansGluten: 'sans gluten (galettes à la place du pain)',
      sansGlutenNote: 'Sans gluten : le burger se sert entre deux galettes de pommes de terre. Notre cuisine travaille aussi le pain : des traces restent possibles.',
      petiotBurger: 'Lo Petiot', petiotSteak: 'Steak haché',
      emporterNon: 'Au restaurant seulement, pas à emporter.',
      surPlaceVariante: 'sur place',
      pasDeSupplement: 'À emporter, les plats partent tels quels, sans supplément ni modification : pour un ingrédient en plus, venez au restaurant.',
      attente: 'Prête en 30 minutes environ.',
      cmdComplet: 'La cuisine a déjà {n} commandes à emporter en cours : appelez-nous pour la vôtre.',
      cmdSoirFerme: 'Pas de commande à emporter le vendredi et le samedi soir : on vous attend au restaurant.',
      appeler: 'Appeler le restaurant',
      priceOnSite: 'prix sur place',
      avisPlus: 'Lire la suite', avisMoins: 'Réduire',
      ouvert: 'Ouvert', ferme: 'Fermé',
      langue: 'Langue', etoiles: '{n} étoiles sur 5', avisN: 'Avis {n}', tamponHaut: 'FRITES', tamponBas: 'MAISON',
      surPlace: 'sur place uniquement',
      surPlaceLong: 'Servi sur place uniquement : à déguster au restaurant.',
      choix: 'Votre choix',
      alcool: 'L\'abus d\'alcool est dangereux pour la santé, à consommer avec modération. Vente d\'alcool interdite aux mineurs : une pièce d\'identité peut être demandée au retrait.',
      homemade: 'fait maison', local: 'du coin',
      veggie: 'végé possible', spicy: 'relevé', raw: 'lait cru',
      allergensFiche: 'Allergènes, d\'après la fiche du restaurant : {a}. Des traces d\'autres allergènes restent possibles.',
      allergens: 'Allergènes d\'après la composition (liste complète à confirmer au restaurant) : {a}.',
      rawNote: '{r}',
      added: 'Dans le sac : {n}',
      removed: 'Retiré du sac',
      asap: 'Au plus tôt',
      lunch: 'Midi', dinner: 'Soir',
      pickupDay: 'Retrait {d}',
      closedToday: 'Fermé aujourd\'hui. Premier retrait possible {d}.',
      needName: 'Indiquez un prénom.',
      needPhone: 'Numéro de téléphone incomplet.',
      needSlot: 'Choisissez un créneau.',
      paying: 'Paiement…',
      orderNum: 'Commande n°',
      noteCuisine: 'Pour la cuisine :',
      pickupAt: 'À retirer {d} à {t}, au comptoir.',
      thanks: 'Merci {n} !',
      simulated: 'Maquette : paiement simulé, rien n\'est débité. La commande arrive au comptoir de démonstration.',
      newOrder: 'Nouvelle commande',
      guests: '{n} couverts', guest1: '1 couvert',
      groupe: 'À partir de {n} personnes, on organise votre table ensemble : appelez-nous pour confirmer la réservation.',
      groupeCall: 'Appeler pour confirmer', telAffiche: '07 60 12 00 63',
      resaSent: 'Demande envoyée',
      resaText: '{g}, {d} à {t}. Le restaurant vous confirme par SMS au {p}.',
      resaAgain: 'Faire une autre demande',
      pickDay: 'Choisissez un jour.',
      pickTime: 'Choisissez une heure.',
      dlvUber: 'Livraison en voiture ou scooter', dlvDeliveroo: 'Livraison en scooter ou vélo', dlvBike: 'Coursiers à vélo, coopérative locale',
      qty: 'Quantité',
      removeOne: 'Retirer un', addOne: 'Ajouter un',
      fidPts: '{n} points',
      fidPt1: '1 point',
      fidPt0: '0 point',
      fidMotPts: 'points',
      fidMotPt1: 'point',
      fidInvite: 'Créez votre carte : le bougnat vous attend au pied des Puys.',
      fidNext: 'Prochain cadeau dans {n} : {c}, au sommet du {p}.',
      fidDone: 'Au sommet du puy de Dôme ! Tous les cadeaux sont à vous.',
      fidRetirer: '{n} cadeau à retirer au comptoir',
      fidRetirerN: '{n} cadeaux à retirer au comptoir',
      fidNum: 'Carte n° {id}',
      fidPalier: '{n} · {p}',
      fidGagne: 'Débloqué : à retirer au comptoir',
      fidRemis: 'Remis au comptoir',
      fidGlisser: 'Faites glisser : toute la chaîne est à parcourir',
      fidReste: 'encore {n}',
      fidPassageN: '{n} personnes · +{n} points',
      fidPassage1: '1 personne · +1 point',
      fidVide: 'Pas encore de passage. À très vite !',
      fidBienvenue: 'Bienvenue {n} ! Votre carte est prête.',
      fidCadeau: 'Cadeau débloqué : {c} !',
      fidSupprConfirm: 'Toucher encore pour supprimer',
      fidSupprime: 'Carte supprimée',
      fidNeedPrenom: 'Indiquez votre prénom.',
      fidNeedNom: 'Indiquez votre nom.',
      fidNeedAccord: 'Cochez la case pour accepter.',
      epuise: 'Épuisé aujourd\'hui',
      epuiseCourt: 'Épuisé',
      plusDispo: '{n} n\'est plus disponible aujourd\'hui : retirez-le du sac.',
      pauseJusqua: 'La cuisine est en plein coup de feu : les commandes en ligne reprennent à {t}. Pour commander tout de suite, appelez-nous :',
      pauseService: 'La cuisine est en plein coup de feu : les commandes en ligne sont en pause. Pour commander, appelez-nous :',
      cmdNouvelle: 'Reçue par le restaurant',
      cmdCuisine: 'En préparation',
      cmdPrete: 'Prête : elle vous attend au comptoir !',
      cmdRetiree: 'Retirée. Bon appétit !',
      cmdAnnulee: 'Annulée par le restaurant : il vous rappelle.',
      resaDemande: 'En attente de la réponse du restaurant',
      resaConfirmee: 'Confirmée : à bientôt !',
      resaVenue: 'Bon appétit !',
      resaRefusee: 'Complet à cette heure : le restaurant vous envoie un SMS.',
      resaAnnulee: 'Annulée par le restaurant.',
      resaDemo: 'Maquette : la demande n\'arrive qu\'au comptoir de démonstration, dans ce même navigateur.',
      fidSmsOui: 'C\'est noté : vous recevrez nos offres par SMS.',
      fidSmsNon: 'C\'est noté : plus de SMS d\'offres.',
      fEnceinte: 'Femme enceinte',
      fContient: 'Contient : {a}',
      fInconnu: 'Composition à demander au restaurant',
      fInconnuLong: 'Composition non détaillée : demandez les allergènes au restaurant.',
      fNote: '{n} plats grisés, d\'après leur composition (à confirmer au restaurant).',
      fNote1: '1 plat grisé, d\'après sa composition (à confirmer au restaurant).',
      fRaz: 'Tout effacer',
      fActifs1: '{n} filtre', fActifsN: '{n} filtres',
      fActifsLong: 'Filtres actifs : {a}. Toucher pour les modifier.',
      fGrossesse: 'Déconseillé aux femmes enceintes : {r} (à confirmer au restaurant).',
      noFilm: '',
    },
    en: {
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      today: 'today', tomorrow: 'tomorrow',
      openUntil: 'Open · until {t}',
      openTonight: 'Tonight from {t}',
      closedOpens: 'Closed · opens {d} at {t}',
      closedExceptOpens: 'Exceptionally closed · opens {d} at {t}',
      exceptTitre: 'Exceptional closure',
      exceptDu: 'from {a} to {b}',
      exceptMidi: 'lunchtime',
      exceptSoir: 'evening',
      closedOpensToday: 'Closed · opens at {t}',
      weekClosed: 'closed',
      weekDaysClosed: 'Sunday, Monday, Tuesday',
      burgersNote: 'Every burger comes as a “Ti\'” (one patty) or a double: +€5 for a second patty, +€3 for a second rösti. Swap the beef for a potato rösti; gluten-free, röstis replace the bun.',
      from: 'from',
      withFries: 'homemade fries', ti: 'Ti\'', double: 'Double', simpleLong: 'Ti\' · one patty', doubleLong: 'Double · two patties',
      steak: 'Beef patty', galette: 'Potato rösti', steakShort: 'Beef patty', galetteShort: 'Veggie rösti',
      photoAVenir: 'photo coming soon',
      painShort: 'Artisan bun', sansGlutenShort: 'Gluten-free', sansGluten: 'gluten-free (röstis instead of the bun)',
      sansGlutenNote: 'Gluten-free: the burger comes between two potato röstis. Our kitchen also handles bread, so traces remain possible.',
      petiotBurger: 'Lo Petiot', petiotSteak: 'Beef patty',
      emporterNon: 'In the restaurant only, not to take away.',
      surPlaceVariante: 'eat in',
      pasDeSupplement: 'Takeaway dishes come as they are, without extras or changes: for an extra ingredient, come to the restaurant.',
      attente: 'Ready in about 30 minutes.',
      cmdComplet: 'The kitchen already has {n} takeaway orders on the go: please call us for yours.',
      cmdSoirFerme: 'No takeaway orders on Friday and Saturday evenings: we look forward to seeing you in the restaurant.',
      appeler: 'Call the restaurant',
      priceOnSite: 'price on site',
      avisPlus: 'Read more', avisMoins: 'Show less',
      ouvert: 'Open', ferme: 'Closed',
      langue: 'Language', etoiles: '{n} stars out of 5', avisN: 'Review {n}', tamponHaut: 'HOMEMADE', tamponBas: 'FRIES',
      surPlace: 'eat in only',
      surPlaceLong: 'Served in the restaurant only.',
      choix: 'Your choice',
      alcool: 'Please drink responsibly. No sale of alcohol to under-18s: ID may be requested at pick-up.',
      homemade: 'homemade', local: 'local',
      veggie: 'veggie option', spicy: 'spicy', raw: 'raw milk',
      allergensFiche: 'Allergens, from the restaurant\'s allergen sheet: {a}. Traces of other allergens remain possible.',
      allergens: 'Allergens from the recipe (full list to be confirmed at the restaurant): {a}.',
      rawNote: '{r}',
      added: 'In your bag: {n}',
      removed: 'Removed from your bag',
      asap: 'Earliest',
      lunch: 'Lunch', dinner: 'Dinner',
      pickupDay: 'Pick-up {d}',
      closedToday: 'Closed today. First pick-up {d}.',
      needName: 'Please add a first name.',
      needPhone: 'This phone number looks incomplete.',
      needSlot: 'Pick a time slot.',
      paying: 'Paying…',
      orderNum: 'Order no.',
      noteCuisine: 'For the kitchen:',
      pickupAt: 'Pick up {d} at {t}, at the counter.',
      thanks: 'Thank you {n}!',
      simulated: 'Demo: simulated payment, nothing is charged. The order reaches the demo counter.',
      newOrder: 'New order',
      guests: '{n} people', guest1: '1 person',
      groupe: 'For {n} people or more, we set up your table together: please call us to confirm the booking.',
      groupeCall: 'Call to confirm', telAffiche: '+33 7 60 12 00 63',
      resaSent: 'Request sent',
      resaText: '{g}, {d} at {t}. The restaurant will confirm by text message to {p}.',
      resaAgain: 'Make another request',
      pickDay: 'Pick a day.',
      pickTime: 'Pick a time.',
      dlvUber: 'Delivered by car or scooter', dlvDeliveroo: 'Delivered by scooter or bike', dlvBike: 'Bike couriers, local co-op',
      qty: 'Quantity',
      removeOne: 'Remove one', addOne: 'Add one',
      fidPts: '{n} points',
      fidPt1: '1 point',
      fidPt0: '0 points',
      fidMotPts: 'points',
      fidMotPt1: 'point',
      fidInvite: 'Create your card: the bougnat is waiting for you at the foot of the volcanoes.',
      fidNext: 'Next gift in {n}: {c}, at the top of the {p}.',
      fidDone: 'At the top of the Puy de Dôme! All the gifts are yours.',
      fidRetirer: '{n} gift to collect at the counter',
      fidRetirerN: '{n} gifts to collect at the counter',
      fidNum: 'Card no. {id}',
      fidPalier: '{n} · {p}',
      fidGagne: 'Unlocked: collect it at the counter',
      fidRemis: 'Collected at the counter',
      fidGlisser: 'Swipe: the whole chain lies ahead',
      fidReste: '{n} to go',
      fidPassageN: '{n} people · +{n} points',
      fidPassage1: '1 person · +1 point',
      fidVide: 'No visits yet. See you soon!',
      fidBienvenue: 'Welcome {n}! Your card is ready.',
      fidCadeau: 'Gift unlocked: {c}!',
      fidSupprConfirm: 'Tap again to delete',
      fidSupprime: 'Card deleted',
      fidNeedPrenom: 'Please add your first name.',
      fidNeedNom: 'Please add your surname.',
      fidNeedAccord: 'Please tick the box to agree.',
      epuise: 'Sold out today',
      epuiseCourt: 'Sold out',
      plusDispo: '{n} is sold out today: please remove it from your bag.',
      pauseJusqua: 'The kitchen is swamped: online orders resume at {t}. To order right now, give us a call:',
      pauseService: 'The kitchen is swamped: online orders are paused. To order, give us a call:',
      cmdNouvelle: 'Received by the restaurant',
      cmdCuisine: 'Being prepared',
      cmdPrete: 'Ready: waiting for you at the counter!',
      cmdRetiree: 'Picked up. Enjoy!',
      cmdAnnulee: 'Cancelled by the restaurant: they will call you.',
      resaDemande: 'Waiting for the restaurant to reply',
      resaConfirmee: 'Confirmed: see you soon!',
      resaVenue: 'Enjoy your meal!',
      resaRefusee: 'Fully booked at that time: the restaurant will text you.',
      resaAnnulee: 'Cancelled by the restaurant.',
      resaDemo: 'Demo: the request only reaches the demo counter, in this same browser.',
      fidSmsOui: 'Done: you\'ll get our offers by text.',
      fidSmsNon: 'Done: no more offer texts.',
      fEnceinte: 'Pregnant',
      fContient: 'Contains: {a}',
      fInconnu: 'Ask the restaurant for the ingredients',
      fInconnuLong: 'Ingredients not listed: ask the restaurant about allergens.',
      fNote: '{n} dishes greyed out, based on their recipe (to be confirmed at the restaurant).',
      fNote1: '1 dish greyed out, based on its recipe (to be confirmed at the restaurant).',
      fRaz: 'Clear all',
      fActifs1: '{n} filter', fActifsN: '{n} filters',
      fActifsLong: 'Active filters: {a}. Tap to change them.',
      fGrossesse: 'Not recommended during pregnancy: {r} (to be confirmed at the restaurant).',
      noFilm: '',
    },
  };

  /* Les langues du site (codes courts) ; le contenu de es et zh arrive par BB.addLang (js/i18n/) */
  const CODES = ['fr', 'en', 'es', 'zh'];
  const LANGS = {
    fr: { nom: 'Français', court: 'FR', html: 'fr', locale: 'fr-FR' },
    en: { nom: 'English', court: 'EN', html: 'en', locale: 'en-GB' },
    es: { nom: 'Español', court: 'ES', html: 'es', locale: 'es-ES' },
    zh: { nom: '中文', court: '中文', html: 'zh-Hans', locale: 'zh-CN' },
  };
  const UI = { en: EN };  // textes du HTML (data-i18n) par langue ; le français reste celui du HTML
  const DATA = {};        // données : texte français → traduction
  BB.LANGS = LANGS;
  BB.LANG_CODES = CODES;
  BB.addLang = function (id, pack) {
    if (!CODES.includes(id) || !pack) return;
    Object.assign(LANGS[id], pack.meta || {});
    UI[id] = pack.ui || {};
    DYN[id] = pack.dyn || {};
    DATA[id] = pack.data || {};
  };
  BB.I18N = { EN, DYN, UI, DATA }; // pour les outils (tools/i18n/)
  // les paquets déjà chargés (js/i18n/bb-lang-*.js passent avant ce fichier : la langue est connue dès le premier rendu)
  (BB.langPacks || []).forEach(([id, pack]) => BB.addLang(id, pack));
  BB.langPacks = { push: ([id, pack]) => BB.addLang(id, pack) };

  function detect() {
    try {
      const q = (new URLSearchParams(location.search).get('lang') || '').toLowerCase().slice(0, 2);
      if (CODES.includes(q)) return q;
    } catch (e) { /* file:// sans recherche */ }
    const saved = BB.store && BB.store.get('lang');
    if (CODES.includes(saved)) return saved;
    const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'fr']).map((l) => String(l).toLowerCase());
    // la première langue du téléphone que le site parle ; sinon l'anglais, langue commune des visiteurs
    // les robots (Google, Bing, assistants IA, aperçus de liens) qui lisent l'adresse sans ?lang= : le français de la page.
    // Sinon Googlebot, réglé en anglais, verrait l'adresse française en anglais (et le hreflang « fr » mentirait).
    if (/bot\b|bot\/|crawl|spider|slurp|facebookexternalhit|google-inspectiontool|chatgpt-user|perplexity-user|claude-user/i.test(navigator.userAgent || '')) return 'fr';
    for (const l of langs) { const c = l.slice(0, 2); if (CODES.includes(c)) return c; }
    return 'en';
  }

  BB.lang = detect();

  /* BB.t('clé', { t: '22h' }) → texte dynamique dans la langue courante */
  BB.t = function (key, vars) {
    let s = DYN[BB.lang] && DYN[BB.lang][key];
    if (s == null && BB.lang !== 'fr') s = DYN.en[key];
    if (s == null) s = DYN.fr[key];
    if (typeof s !== 'string') return s;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  };
  /* Texte d'un objet { fr, en } dans une langue : la sienne, sinon le dictionnaire de la langue (clé : le français),
     sinon l'anglais, sinon le français */
  BB.trLang = function (o, lang) {
    if (o == null) return '';
    if (typeof o === 'string') return o;
    if (o[lang] != null) return o[lang];
    const d = DATA[lang];
    if (d && o.fr != null && d[o.fr] != null) return d[o.fr];
    return (lang !== 'fr' && o.en) || o.fr || '';
  };
  BB.tr = (o) => BB.trLang(o, BB.lang);

  /* 22h, 22h15 (fr) / 10 pm, 10:15 pm (en) */
  BB.fmtTime = function (hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    if (BB.lang === 'en') {
      const hh = ((h + 11) % 12) + 1;
      return hh + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm');
    }
    if (BB.lang === 'fr') return h + 'h' + (m ? String(m).padStart(2, '0') : '');
    return h + ':' + String(m).padStart(2, '0'); // es, zh : 22:00
  };
  /* un jour : « mercredi 30 », « jeudi 1 oct. » ; en chinois « 9月30日（星期三） » */
  BB.fmtJour = function (d, mois) {
    const j = BB.t('days')[d.getDay()];
    if (BB.lang === 'zh') return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + j + '）';
    return j + ' ' + d.getDate() + (mois ? ' ' + BB.t('months')[d.getMonth()] : '');
  };
  /* une énumération : « a, b, c » ; en chinois « a、b、c » */
  BB.liste = (arr) => arr.join(BB.lang === 'zh' ? '、' : ', ');
  /* un nombre à la façon de la langue (4,6 · 4.6) */
  BB.fmtNum = (n, dec = 1) => new Intl.NumberFormat((LANGS[BB.lang] || LANGS.fr).locale, { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);
  const NF = {};
  BB.fmtPriceL = (n) => {
    if (n == null) return BB.t('priceOnSite');
    const loc = (LANGS[BB.lang] || LANGS.fr).locale;
    return (NF[loc] || (NF[loc] = new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR' }))).format(n);
  };

  /* Applique la langue aux textes marqués data-i18n (le français d'origine est gardé la première fois) */
  const texte = (k) => (BB.lang === 'fr' ? null : UI[BB.lang] && UI[BB.lang][k] != null ? UI[BB.lang][k] : EN[k]);
  function apply() {
    document.documentElement.lang = (LANGS[BB.lang] || LANGS.fr).html;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (el.dataset.fr == null) el.dataset.fr = el.innerHTML;
      const v = texte(k);
      el.innerHTML = v != null ? v : el.dataset.fr;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, k] = pair.split(':');
        const keep = 'fr' + attr.replace(/[^a-z]/gi, '');
        if (el.dataset[keep] == null) el.dataset[keep] = el.getAttribute(attr) || '';
        const v = texte(k);
        el.setAttribute(attr, v != null ? v : el.dataset[keep]);
      });
    });
    // les nombres écrits dans la page (la note Google) : virgule ou point selon la langue
    document.querySelectorAll('[data-nombre]').forEach((el) => { el.textContent = BB.fmtNum(Number(el.dataset.nombre)); });
    // le titre et la description de la page (le français d'origine est gardé la première fois)
    const md = document.querySelector('meta[name="description"]');
    if (apply.titreFr == null) { apply.titreFr = document.title; apply.descFr = md ? md.content : ''; }
    document.title = texte('meta.title') || apply.titreFr;
    if (md) md.content = texte('meta.desc') || apply.descFr;
    // l'adresse canonique de la langue affichée (?lang=en…), comme le déclarent les hreflang et le sitemap
    const can = document.querySelector('link[rel="canonical"]');
    if (can) {
      if (apply.canonFr == null) apply.canonFr = can.href.split('?')[0];
      can.href = apply.canonFr + (BB.lang === 'fr' ? '' : '?lang=' + BB.lang);
    }
    // le sélecteur : la langue courante sur le bouton, cochée dans la liste
    const cur = document.getElementById('lang-cur'), btn = document.getElementById('lang-btn');
    if (cur) cur.textContent = (LANGS[BB.lang] || LANGS.fr).court;
    if (btn) btn.setAttribute('aria-label', (LANGS[BB.lang] || LANGS.fr).court + ' · ' + BB.t('langue') + ' : ' + (LANGS[BB.lang] || LANGS.fr).nom);
    document.querySelectorAll('#lang-list [data-lang]').forEach((b) => {
      if (b.dataset.lang === BB.lang) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  BB.setLang = function (l) {
    if (!CODES.includes(l)) return;
    BB.lang = l;
    BB.store.set('lang', l);
    apply();
    BB.emit('lang', l);
  };
  BB.applyLang = apply;
})();
