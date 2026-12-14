/* © 2026 Agent 33 (Lonjaret EI) · Tous droits réservés · Reproduction et réutilisation interdites, voir LICENSE */
/* ==========================================================================
   Bougnat Burger — les données : UNE seule source pour le français et l'anglais
   (la carte anglaise n'est plus une copie ressaisie à la main : chaque plat porte
   ses deux langues, son prix et ses mentions au même endroit).
   Sources : bougnatburger.fr (pages carte, septembre 2026) et fiche Google.
   À CONFIRMER avec le restaurant : voir les commentaires « ⚠ ».
   ========================================================================== */
(function () {
  'use strict';
  const BB = (window.BB = window.BB || {});

  /* ---------- Le restaurant ---------- */
  BB.INFO = {
    name: 'Bougnat Burger',
    since: '2012-02-02', // « depuis le 02 février 2012 » (page Bougnat Burger de leur site)
    address: { street: '10 boulevard Léon-Malfreyt', zip: '63000', city: 'Clermont-Ferrand' },
    geo: { lat: 45.7739412, lng: 3.0856348 },
    phone: '+33760120063',
    phoneLabel: '07 60 12 00 63',
    email: 'bougnatburger@hotmail.fr', // ⚠ leurs mentions légales donnent contact@bougnatburger.fr
    instagram: 'https://www.instagram.com/bougnatburger/',
    facebook: 'https://www.facebook.com/BougnatBurger',
    google: {
      place: 'https://www.google.com/maps/place/?q=place_id:ChIJ-SIFuukb90cRnD9t-Ioq67Y',
      review: 'https://search.google.com/local/writereview?placeid=ChIJ-SIFuukb90cRnD9t-Ioq67Y',
      rating: 4.6, count: 2039, asOf: '2026-09-27',
    },
    directions: {
      google: 'https://www.google.com/maps/dir/?api=1&destination=45.7739412,3.0856348&destination_place_id=ChIJ-SIFuukb90cRnD9t-Ioq67Y',
      apple: 'https://maps.apple.com/?daddr=10+boulevard+L%C3%A9on-Malfreyt,+63000+Clermont-Ferrand&dirflg=w',
    },
    delivery: [
      { id: 'ubereats', name: 'Uber Eats', url: 'https://www.ubereats.com/fr/store/bougnat-burger-clermont/liGEKfrmXW-DfAmCzAOFBA' },
      { id: 'deliveroo', name: 'Deliveroo', url: 'https://deliveroo.fr/fr/menu/clermont-ferrand/centre-ville/bougnat-burger' },
      { id: 'raboule', name: 'Raboule', url: 'https://cyclome.coopcycle.org/fr/restaurant/15-bougnat-burger', bike: true },
    ],
    /* Horaires (heure de Paris) : jour 0 = dimanche. Identiques sur le site et sur Google (27/09/2026). */
    hours: {
      0: [], 1: [], 2: [],
      3: [['11:30', '14:00'], ['18:30', '22:00']],
      4: [['11:30', '14:00'], ['18:30', '22:00']],
      5: [['11:30', '14:00'], ['18:30', '22:15']],
      6: [['11:30', '14:00'], ['18:30', '22:15']],
    },
    /* Créneaux de réservation proposés par leur module actuel (VikRestaurants) */
    tableSlots: { midi: ['11:30', '12:00', '12:30', '13:00', '13:30'], soir: ['18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30'] },
    /* À emporter : pas le soir du vendredi ni du samedi (la salle est pleine) ; une commande est prête 30 minutes
       après avoir été passée ; au-delà de 4 commandes en cours en cuisine, on appelle le restaurant. */
    emporter: { soirFerme: [5, 6], attente: 30, maxEnCours: 4 },
    maxGuests: 40,        // le compteur de couverts va jusque-là
    groupFrom: 10,        // à partir de 10 : on appelle pour confirmer
    /* Le comptoir de François : un dépôt privé à part (bougnat-comptoir), derrière Cloudflare Access.
       Le QR code de la carte de fidélité d'un client y mène. null : le dossier comptoir/ à côté de la page
       (en développement, le comptoir est rangé dans le dossier du site). ⚠ À la mise en ligne : son adresse,
       par exemple 'https://comptoir.bougnatburger.fr/'. */
    // MAQUETTE : publié sur GitHub Pages, au même domaine que le site (donc les mêmes données de démo dans le navigateur)
    // en attendant le comptoir en ligne, le QR code mène à une page « bientôt » du site (le comptoir lit le ?carte= de toute adresse)
    comptoir: 'https://maliciousmusic.github.io/bougnat-burger/carte-fidelite/',
  };

  /* ---------- Libellés partagés ---------- */
  const SIDES = { fr: 'Servi avec frites maison et salade.', en: 'Served with homemade fries and salad.' };
  /* Les fromages au lait cru (non pasteurisés, d'après leur carte) : Saint-Nectaire fermier et Salers.
     Bleu d'Auvergne, Cantal jeune, Carré d'Aurillac et chèvre sont pasteurisés. */
  const RAW = {
    stn: { fr: 'Fromage au lait cru : Saint-Nectaire fermier.', en: 'Raw-milk cheese: farmhouse Saint-Nectaire.' },
    salers: { fr: 'Fromages au lait cru : Salers et Saint-Nectaire fermier.', en: 'Raw-milk cheeses: Salers and farmhouse Saint-Nectaire.' },
  };
  // Ingrédients des burgers, avec les mots de leur carte (pour les descriptions ; l'ordre d'empilement du dessin est dans bb-burger.js)
  const I = {
    pain: { fr: 'pain burger artisanal', en: 'artisan burger bun' },
    steak: { fr: 'steak haché bouchère', en: 'butcher-style beef patty' },
    ouGalette: { fr: 'ou galette de pommes de terre', en: 'or a potato rösti instead (veggie)' },
    galette: { fr: 'galette de pommes de terre', en: 'potato rösti' },
    lard: { fr: 'lard grillé', en: 'grilled bacon' },
    sansGluten: { fr: 'galette de pommes de terre (à la place du pain)', en: 'potato rösti (instead of the bun)' }, // le dessin sans gluten
    stn: { fr: 'Saint-Nectaire fermier AOP', en: 'farmhouse Saint-Nectaire PDO' },
    bleu: { fr: 'Bleu d\'Auvergne AOP', en: 'Bleu d\'Auvergne PDO' },
    cantal: { fr: 'Cantal jeune AOP', en: 'young Cantal PDO' },
    salers: { fr: 'Salers AOP', en: 'Salers PDO cheese' },
    aurillac: { fr: 'Carré d\'Aurillac', en: 'Carré d\'Aurillac soft cheese' }, // ⚠ leur carte écrit « AOP » : ce n'en est pas une
    chevre: { fr: 'fromage de chèvre', en: 'goat\'s cheese' },
    jambon: { fr: 'jambon sec', en: 'dry-cured ham' },
    chorizo: { fr: 'chorizo', en: 'chorizo' },
    poivrons: { fr: 'poivron au paprika mariné maison', en: 'homemade paprika-marinated peppers' },
    tomates: { fr: 'tomate', en: 'tomato' },
    paillasson: { fr: 'pomme paillasson', en: 'crispy potato straw cake' },
    noix: { fr: 'noix', en: 'walnuts' },
    miel: { fr: 'miel', en: 'honey' },
    salade: { fr: 'salade mélangée', en: 'mixed salad' },
    sStn: { fr: 'sauce au Saint-Nectaire fermier AOP maison', en: 'homemade farmhouse Saint-Nectaire PDO sauce' },
    sBleu: { fr: 'sauce au Bleu d\'Auvergne AOP maison', en: 'homemade Bleu d\'Auvergne PDO sauce' },
    sChili: { fr: 'sauce chili maison', en: 'homemade chili sauce' },
    sCiboulette: { fr: 'sauce crème ciboulette maison', en: 'homemade sour cream and chive sauce' },
  };
  BB.ING = I;

  /* ---------- Les burgers (leur carte papier, octobre 2026) ----------
     prix : le Ti' (un steak). Le double : +5 € avec un second steak, +3 € avec une seconde galette (BB.DOUBLE).
     Le steak s'échange contre une galette de pommes de terre ; sans gluten, des galettes remplacent le pain.
     Allergènes : ceux de leur fiche « Informations destinées aux personnes allergiques » (allergenesFiche). */
  BB.DOUBLE = { steak: 5, galette: 3 };
  const FICHE = ['gluten', 'oeufs', 'lait', 'moutarde', 'sesame']; // commun à tous les burgers de la fiche
  const burger = (id, fr, en, price, ings, extra = {}) => ({
    id, cat: 'burgers', name: { fr, en }, price, double: Math.round((price + BB.DOUBLE.steak) * 100) / 100,
    ings, veggie: ings.includes('ouGalette') || ings.includes('galette'), sansGluten: true,
    allergens: ings.includes('noix') ? [...FICHE, 'fruitsACoque'] : FICHE, allergenesFiche: true,
    raw: extra.raw || null, signature: !!extra.signature, spicy: !!extra.spicy,
    tagline: extra.tagline || null,
  });
  BB.BURGER_LIST = [
    burger('mefia-te', 'Mefia Te', 'Mefia Te', 18.9,
      ['pain', 'steak', 'ouGalette', 'lard', 'bleu', 'stn', 'tomates', 'paillasson', 'noix', 'salade', 'sStn'],
      { raw: 'stn', signature: true, tagline: { fr: 'Bleu et Saint-Nectaire d\'un coup. « Méfie-toi » : il est copieux.', en: 'Bleu and Saint-Nectaire at once. "Watch out": it\'s a big one.' } }),
    burger('bougnat', 'Bougnat', 'Bougnat', 16.9,
      ['pain', 'steak', 'ouGalette', 'lard', 'stn', 'paillasson', 'salade', 'sStn'],
      { raw: 'stn', signature: true, tagline: { fr: 'Le classique de la maison : Saint-Nectaire et lard grillé.', en: 'The house classic: Saint-Nectaire and grilled bacon.' } }),
    burger('gourmand', 'Gourmand', 'Gourmand', 18.9,
      ['pain', 'steak', 'ouGalette', 'lard', 'bleu', 'stn', 'paillasson', 'noix', 'salade', 'sStn'], { raw: 'stn' }),
    burger('vulcano', 'Vulcano', 'Vulcano', 16.9,
      ['pain', 'steak', 'ouGalette', 'cantal', 'chorizo', 'paillasson', 'poivrons', 'salade', 'sChili'],
      { spicy: true, signature: true, tagline: { fr: 'Chorizo, poivrons et sauce chili : ça gronde.', en: 'Chorizo, peppers and chili sauce: it rumbles.' } }),
    burger('blue', 'Blue', 'Blue', 16.9,
      ['pain', 'steak', 'ouGalette', 'bleu', 'paillasson', 'noix', 'salade', 'sBleu']),
    burger('rillac', 'Rillac', 'Rillac', 17.9,
      ['pain', 'steak', 'ouGalette', 'aurillac', 'paillasson', 'noix', 'salade', 'sBleu']),
    burger('salers', 'Salers', 'Salers', 20.9,
      ['pain', 'steak', 'ouGalette', 'lard', 'salers', 'paillasson', 'salade', 'sStn'], { raw: 'salers' }),
    burger('cabri', 'Cabri', 'Cabri', 18.9,
      ['pain', 'steak', 'ouGalette', 'lard', 'chevre', 'miel', 'salade', 'sCiboulette']),
    burger('vegetario', 'Vegetario', 'Vegetario', 15.9,
      ['pain', 'galette', 'cantal', 'tomates', 'poivrons', 'salade', 'sCiboulette']),
    burger('mefiano', 'Mefiano', 'Mefiano', 21.9,
      ['pain', 'steak', 'ouGalette', 'lard', 'bleu', 'stn', 'chevre', 'paillasson', 'noix', 'tomates', 'chorizo', 'poivrons', 'salade', 'sStn'],
      { raw: 'stn', tagline: { fr: 'Tout le terroir dans un seul pain.', en: 'The whole region in one bun.' } }),
  ];
  // le Vegetario n'a que la galette : son double est une seconde galette
  BB.BURGER_LIST.find((b) => b.id === 'vegetario').double = 15.9 + BB.DOUBLE.galette;

  /* ---------- Le reste de la carte ----------
     surPlace : servi au restaurant seulement (pas dans les commandes à emporter) ; le prix reste affiché.
     À commander en ligne (à emporter) : les burgers, les wraps, les canettes et les bières en bouteille ;
     le reste (grillades, salades, Lo Petiot, desserts, suppléments…) s'affiche avec son prix, sur place uniquement. */
  BB.MENU_OTHER = [
    // Grillades
    { id: 'steak-hache', cat: 'viandes', name: { fr: 'Steak haché bouchère', en: 'Butcher-style beef patty' }, price: 16.9, surPlace: true,
      desc: { fr: 'Steak haché bouchère de 180 g, viande bovine origine France.', en: '180 g butcher-style beef patty, French beef.' }, sides: true },
    { id: 'bavette', cat: 'viandes', name: { fr: 'Bavette', en: 'Flank steak' }, price: 20.9, surPlace: true,
      desc: { fr: 'Bavette de bœuf, viande bovine origine France.', en: 'Beef flank steak, French beef.' }, sides: true },
    // Salades
    { id: 'sancy', cat: 'salades', name: { fr: 'Sancy', en: 'Sancy' }, price: 16.9, surPlace: true, raw: 'stn',
      desc: { fr: 'Salade mélangée, toasts chauds de Saint-Nectaire fermier AOP et de Bleu d\'Auvergne AOP, Cantal jeune AOP, jambon sec, tomates cerises.', en: 'Mixed salad, warm toasts of farmhouse Saint-Nectaire PDO and Bleu d\'Auvergne PDO, young Cantal PDO, dry-cured ham, cherry tomatoes.' } },
    { id: 'auvergnate', cat: 'salades', name: { fr: 'L\'Auvergnate', en: 'L\'Auvergnate' }, price: 15.9, surPlace: true,
      desc: { fr: 'Salade mélangée, jambon sec, Bleu d\'Auvergne AOP, Cantal jeune AOP, noix, tomates cerises.', en: 'Mixed salad, dry-cured ham, Bleu d\'Auvergne PDO, young Cantal PDO, walnuts, cherry tomatoes.' } },
    { id: 'chevre-chaud', cat: 'salades', name: { fr: 'Chèvre chaud', en: 'Warm goat\'s cheese' }, price: 16.9, surPlace: true,
      desc: { fr: 'Salade mélangée, toasts de chèvre chaud, miel, jambon sec, pignons de pin, fines herbes, tomates cerises.', en: 'Mixed salad, warm goat\'s cheese toasts, honey, dry-cured ham, pine nuts, fine herbs, cherry tomatoes.' } },
    { id: 'vercingetorix', cat: 'salades', name: { fr: 'Vercingétorix vs César', en: 'Vercingetorix vs Caesar' }, price: 16.9, surPlace: true,
      desc: { fr: 'Salade mélangée, Cantal jeune AOP, poulet mariné maison, poivron au paprika mariné maison, croûtons maison, tomates cerises.', en: 'Mixed salad, young Cantal PDO, homemade marinated chicken, homemade paprika-marinated peppers, homemade croutons, cherry tomatoes.' } },
    { id: 'allier', cat: 'salades', name: { fr: 'L\'Allier', en: 'L\'Allier' }, price: 16.9, surPlace: true,
      desc: { fr: 'Salade mélangée, saumon fumé en Auvergne, Bleu d\'Auvergne AOP, Cantal jeune AOP, tomates cerises.', en: 'Mixed salad, salmon smoked in Auvergne, Bleu d\'Auvergne PDO, young Cantal PDO, cherry tomatoes.' } },
    // Wraps
    { id: 'wrap-saumon', cat: 'wraps', name: { fr: 'Wrap saumon', en: 'Salmon wrap' }, price: 16.9, sides: true,
      desc: { fr: 'Galette de blé, saumon fumé en Auvergne, tomate, salade mélangée, sauce à l\'aneth maison.', en: 'Wheat tortilla, salmon smoked in Auvergne, tomato, mixed salad, homemade dill sauce.' } },
    { id: 'wrap-poulet', cat: 'wraps', name: { fr: 'Wrap poulet', en: 'Chicken wrap' }, price: 16.9, sides: true,
      desc: { fr: 'Galette de blé, poulet mariné maison, tomate, poivron au paprika mariné maison, salade mélangée, sauce crème curry maison.', en: 'Wheat tortilla, homemade marinated chicken, tomato, homemade paprika-marinated peppers, mixed salad, homemade creamy curry sauce.' } },
    { id: 'wrap-chevre', cat: 'wraps', name: { fr: 'Wrap chèvre', en: 'Goat\'s cheese wrap' }, price: 16.9, sides: true,
      desc: { fr: 'Galette de blé, fromage de chèvre, miel, jambon sec, tomate, salade mélangée, sauce crème ciboulette maison.', en: 'Wheat tortilla, goat\'s cheese, honey, dry-cured ham, tomato, mixed salad, homemade sour cream and chive sauce.' } },
    // Enfant : le burger Lo Petiot ou un steak haché, servis avec frites et salade, puis la glace et le sirop
    { id: 'petiot', cat: 'enfant', name: { fr: 'Lo Petiot', en: 'Lo Petiot' }, price: 13.9, surPlace: true, burger: true, sides: true, raw: 'stn', sansGluten: true,
      allergens: FICHE, allergenesFiche: true,
      desc: { fr: 'Pain burger artisanal, steak haché bouchère, salade mélangée, tomate, Cantal jeune AOP, sauce au Saint-Nectaire fermier AOP maison. Ou un steak haché bouchère. Avec la glace du menu enfant et un sirop. Réservé aux moins de 12 ans.', en: 'Artisan bun, butcher-style beef patty, mixed salad, tomato, young Cantal PDO, homemade farmhouse Saint-Nectaire PDO sauce. Or a plain beef patty. With the kids\' ice cream and a cordial. Under 12s only.' } },
    // Suppléments : au restaurant seulement (pas de supplément dans les commandes à emporter)
    { id: 'sup-ingredient', cat: 'supplements', name: { fr: 'Ingrédient', en: 'Extra ingredient' }, price: 2, surPlace: true },
    { id: 'sup-frites', cat: 'supplements', name: { fr: 'Assiette de frites maison', en: 'Plate of homemade fries' }, price: 5.9, surPlace: true },
    { id: 'sup-steak', cat: 'supplements', name: { fr: 'Steak haché bouchère', en: 'Butcher-style beef patty' }, price: 5, surPlace: true },
    { id: 'sup-sauce', cat: 'supplements', name: { fr: 'Sauce', en: 'Sauce' }, surPlace: true, allergens: ['lait'], raw: 'stn',
      desc: { fr: 'Au Saint-Nectaire fermier AOP ou au Bleu d\'Auvergne AOP.', en: 'Farmhouse Saint-Nectaire PDO or Bleu d\'Auvergne PDO.' },
      variants: [
        { id: 'petite', name: { fr: 'Petite', en: 'Small' }, price: 1 },
        { id: 'grande', name: { fr: 'Grande', en: 'Large' }, price: 2 },
      ] },
    // Desserts : sur place seulement. Prix relevés sur leur carte à emporter Raboule/CoopCycle (27/09/2026), ⚠ à confirmer.
    { id: 'tarte-citron', cat: 'desserts', name: { fr: 'Tarte au citron meringuée', en: 'Lemon meringue tart' }, price: 7.9, surPlace: true, allergens: ['gluten', 'oeufs', 'lait'],
      desc: { fr: 'Pâte sucrée, crème au citron et meringue.', en: 'Sweet shortcrust pastry, lemon cream and meringue.' } },
    { id: 'framboisier', cat: 'desserts', name: { fr: 'Framboisier', en: 'Raspberry cake' }, price: 7.9, surPlace: true, homemade: true, allergens: ['gluten', 'oeufs', 'lait', 'fruitsACoque'],
      desc: { fr: 'Génoise nature, mousse bavaroise, framboises, amandes hachées torréfiées.', en: 'Plain sponge, Bavarian cream, raspberries, toasted chopped almonds.' } },
    { id: 'foret-noire', cat: 'desserts', name: { fr: 'Forêt noire', en: 'Black Forest cake' }, price: 7.9, surPlace: true, homemade: true, allergens: ['gluten', 'oeufs', 'lait'],
      desc: { fr: 'Génoise au chocolat, chantilly maison, copeaux de chocolat au lait. Sans cerises, sans alcool.', en: 'Chocolate sponge, homemade whipped cream, milk chocolate shavings. No cherries, no alcohol.' } },
    { id: 'moelleux', cat: 'desserts', name: { fr: 'Moelleux au chocolat', en: 'Chocolate molten cake' }, price: 5.9, surPlace: true, oeufsCrus: true, allergens: ['gluten', 'oeufs', 'lait'],
      desc: { fr: 'Gâteau au chocolat au cœur fondant, servi tiède.', en: 'Chocolate cake with a molten centre, served warm.' } },
    { id: 'nougat-glace', cat: 'desserts', name: { fr: 'Nougat glacé', en: 'Iced nougat' }, price: 5.9, surPlace: true, allergens: ['lait', 'fruitsACoque'],
      desc: { fr: 'Crème fraîche, abricots, raisins secs, noisettes, pistaches et amandes.', en: 'Fresh cream, apricots, raisins, hazelnuts, pistachios and almonds.' } },
    { id: 'tiramisu-framboise', cat: 'desserts', name: { fr: 'Tiramisu framboise', en: 'Raspberry tiramisu' }, price: null, allergens: ['gluten', 'oeufs', 'lait'], oeufsCrus: true, surPlace: true, homemade: true },
    { id: 'tiramisu-cafe', cat: 'desserts', name: { fr: 'Tiramisu café', en: 'Coffee tiramisu' }, price: null, allergens: ['gluten', 'oeufs', 'lait'], oeufsCrus: true, surPlace: true, homemade: true },
    { id: 'mousse-chocolat', cat: 'desserts', name: { fr: 'Mousse au chocolat', en: 'Chocolate mousse' }, price: null, allergens: ['oeufs', 'lait'], oeufsCrus: true, surPlace: true, homemade: true },
    { id: 'givres', cat: 'desserts', name: { fr: 'Citron, coco ou orange givrés', en: 'Frosted lemon, coconut or orange' }, price: null, compoInconnue: true, surPlace: true },
    { id: 'glaces', cat: 'desserts', name: { fr: 'Glaces et sorbets', en: 'Ice creams and sorbets' }, price: null, compoInconnue: true, surPlace: true },
    { id: 'plateau', cat: 'desserts', name: { fr: 'Plateau gourmand', en: 'Dessert platter' }, price: null, compoInconnue: true, surPlace: true },
    // Boissons (leurs cartes « Boissons & Apéritifs », « des Bières » et « des Vins ») : une vignette ou une ligne par famille,
    // le choix dans la fiche (variants). Une variante surPlace se boit au restaurant seulement.
    // teinte : pour le dessin (couleur de la bière, du vin, du soda).
    { id: 'softs', cat: 'boissons', name: { fr: 'Softs', en: 'Soft drinks' },
      desc: { fr: 'Sodas, thé glacé, sirops et limonade. À emporter : les canettes.', en: 'Sodas, iced tea, cordials and lemonade. To take away: the cans.' },
      variants: [
        { id: 'coca', teinte: 'cola', name: { fr: 'Coca-Cola', en: 'Coca-Cola' }, desc: { fr: 'Canette 33 cl', en: '33 cl can' }, price: 3.9 },
        { id: 'coca-cherry', teinte: 'cola', name: { fr: 'Coca-Cola Cherry', en: 'Coca-Cola Cherry' }, desc: { fr: 'Canette 33 cl', en: '33 cl can' }, price: 3.9 },
        { id: 'coca-zero', teinte: 'cola', name: { fr: 'Coca-Cola Zéro', en: 'Coca-Cola Zero' }, desc: { fr: 'Canette 33 cl', en: '33 cl can' }, price: 3.9 },
        { id: 'sprite', teinte: 'eau', name: { fr: 'Sprite', en: 'Sprite' }, desc: { fr: 'Canette 33 cl', en: '33 cl can' }, price: 3.9 },
        { id: 'perrier', teinte: 'eau', name: { fr: 'Perrier', en: 'Perrier' }, desc: { fr: 'Canette 33 cl', en: '33 cl can' }, price: 3.9 },
        { id: 'orangina', teinte: 'orange', name: { fr: 'Orangina', en: 'Orangina' }, desc: { fr: '25 cl', en: '25 cl' }, price: 3.9, surPlace: true },
        { id: 'fuze-tea', teinte: 'the', name: { fr: 'Fuze Tea', en: 'Fuze Tea' }, desc: { fr: '25 cl', en: '25 cl' }, price: 3.9, surPlace: true },
        { id: 'limonade', teinte: 'eau', name: { fr: 'Limonade', en: 'Lemonade' }, desc: { fr: '25 cl', en: '25 cl' }, price: 3.5, surPlace: true },
        { id: 'diabolo', teinte: 'jus', name: { fr: 'Diabolo', en: 'Diabolo (lemonade and cordial)' }, desc: { fr: '25 cl', en: '25 cl' }, price: 3.9, surPlace: true },
        { id: 'sirop', teinte: 'jus', name: { fr: 'Sirop à l\'eau', en: 'Cordial with water' }, desc: { fr: 'Grenadine, citron, menthe, fraise, pêche, pomme, cerise ou orgeat', en: 'Grenadine, lemon, mint, strawberry, peach, apple, cherry or orgeat' }, price: 3, surPlace: true },
      ] },
    { id: 'pression', cat: 'boissons', name: { fr: 'Bières pression de la Brasserie des Sagnes', en: 'Brasserie des Sagnes draught beer' }, local: true, alcool: true, surPlace: true, allergens: ['gluten'],
      desc: { fr: 'Bière artisanale à la pression.', en: 'Craft beer on draught.' },
      variants: [
        { id: 'demi', teinte: 'blonde', name: { fr: 'Le demi', en: 'Half pint' }, desc: { fr: '25 cl', en: '25 cl' }, price: 4.5 },
        { id: 'pinte', teinte: 'blonde', name: { fr: 'La pinte', en: 'Pint' }, desc: { fr: '50 cl', en: '50 cl' }, price: 8.5 },
      ] },
    { id: 'sagnes', cat: 'boissons', name: { fr: 'Bières de la Brasserie des Sagnes', en: 'Brasserie des Sagnes craft beers' }, local: true, alcool: true, allergens: ['gluten'],
      desc: { fr: 'Installée dans les Combrailles, à la Crouzille, depuis 2001 : bières ni filtrées ni pasteurisées, refermentées en bouteille (un dépôt de levures naturel). Bouteilles de 33 cl.', en: 'Brewing in the Combrailles, at La Crouzille, since 2001: unfiltered, unpasteurised beers, bottle-conditioned (a natural yeast deposit). 33 cl bottles.' },
      variants: [
        { id: 'blonde', teinte: 'blonde', name: { fr: 'Blonde des Sagnes', en: 'Blonde des Sagnes' }, desc: { fr: 'Blonde · parfums maltés, douce amertume · 6 %', en: 'Blonde · malty, gentle bitterness · 6%' }, price: 6.9 },
        { id: 'ambree', teinte: 'ambree', name: { fr: 'Ambrée des Sagnes', en: 'Ambrée des Sagnes' }, desc: { fr: 'Ambrée · notes caramélisées, légère amertume · 6 %', en: 'Amber · caramel notes, light bitterness · 6%' }, price: 6.9 },
        { id: 'owl-beer', teinte: 'blonde', name: { fr: 'Owl Beer Pale Ale', en: 'Owl Beer Pale Ale' }, desc: { fr: 'Pale ale · parfums fruités, amertume équilibrée · 5,5 %', en: 'Pale ale · fruity, balanced bitterness · 5.5%' }, price: 6.9 },
        { id: 'boom-shiva', teinte: 'ipa', name: { fr: 'Boom Shiva', en: 'Boom Shiva' }, desc: { fr: 'IPA · parfums fruités, amertume franche · 5 %', en: 'IPA · fruity, frank bitterness · 5%' }, price: 6.9 },
        { id: 'white-lab-ale', teinte: 'blanche', name: { fr: 'White Lab Ale', en: 'White Lab Ale' }, desc: { fr: 'Blanche · parfums fruités, amertume désaltérante · 5 %', en: 'White beer · fruity, refreshing bitterness · 5%' }, price: 6.9 },
        { id: 'black-sands', teinte: 'noire', name: { fr: 'Black Sands', en: 'Black Sands' }, desc: { fr: 'Noire · texture veloutée, douce amertume · 5,9 %', en: 'Dark · velvety, gentle bitterness · 5.9%' }, price: 6.9 },
        { id: 'punk-a-sagnes', teinte: 'blonde', name: { fr: 'Punk à Sagnes', en: 'Punk à Sagnes' }, desc: { fr: 'Triple · douce, bonne amertume, pétillance vive · 10 %', en: 'Tripel · smooth, good bitterness, lively fizz · 10%' }, price: 6.9 },
      ] },
    { id: 'desprat', cat: 'boissons', name: { fr: 'Bières de la Brasserie Desprat', en: 'Brasserie Desprat beers' }, local: true, alcool: true, allergens: ['gluten'],
      desc: { fr: 'Bière artisanale auvergnate, brassée exclusivement avec de l\'orge des hauts plateaux d\'Auvergne. Bouteilles de 33 cl.', en: 'Auvergne craft beer, brewed only with barley from the Auvergne high plateaus. 33 cl bottles.' },
      variants: [
        { id: 'antidote', teinte: 'ambree', name: { fr: 'Antidote bio', en: 'Antidote (organic)' }, desc: { fr: 'Ambrée bio · à la châtaigne et à la gentiane · 6 %', en: 'Organic amber · chestnut and gentian · 6%' }, price: 6.9 },
        { id: 'noix-dordogne', teinte: 'ambree', allergens: ['fruitsACoque'], name: { fr: 'Noix de Dordogne', en: 'Noix de Dordogne' }, desc: { fr: 'Ambrée · aux noix · 6 %', en: 'Amber · with walnuts · 6%' }, price: 6.9 },
        { id: 'cloche-rouge', teinte: 'ambree', name: { fr: 'La Cloche Rouge', en: 'La Cloche Rouge' }, desc: { fr: 'Rouge · aux baies rouges · 6 %', en: 'Red · with red berries · 6%' }, price: 6.9 },
        { id: 'maux-croises', teinte: 'ambree', name: { fr: 'Maux Croisés', en: 'Maux Croisés' }, desc: { fr: 'Cuivrée · triple fermentation · 8 %', en: 'Copper · triple fermentation · 8%' }, price: 6.9 },
        { id: 'lulu-sucree', teinte: 'blanche', name: { fr: 'Lulu la Sucrée', en: 'Lulu la Sucrée' }, desc: { fr: 'Blanche · aux framboises · 5 %', en: 'White beer · with raspberries · 5%' }, price: 6.9 },
        { id: 'flagrant-desir', teinte: 'blanche', name: { fr: 'Flagrant Désir', en: 'Flagrant Désir' }, desc: { fr: 'Blanche · aux myrtilles · 6 %', en: 'White beer · with blueberries · 6%' }, price: 6.9 },
        { id: 'druides', teinte: 'blanche', name: { fr: 'La Bière des Druides', en: 'La Bière des Druides' }, desc: { fr: 'Blanche · à la verveine · 5 %', en: 'White beer · with verbena · 5%' }, price: 6.9 },
        { id: 'planeze', teinte: 'blonde', name: { fr: 'La Planèze', en: 'La Planèze' }, desc: { fr: 'Blonde · aux lentilles de Saint-Flour · 5 %', en: 'Blonde · with Saint-Flour lentils · 5%' }, price: 6.9 },
        { id: 'fee-effet', teinte: 'blonde', name: { fr: 'Fée de l\'Effet', en: 'Fée de l\'Effet' }, desc: { fr: 'Blonde · au miel du Cantal · 6 %', en: 'Blonde · with Cantal honey · 6%' }, price: 6.9 },
        { id: 'organic', teinte: 'blonde', name: { fr: 'Organic bio', en: 'Organic' }, desc: { fr: 'Blonde bio · aux céréales d\'Auvergne · 5 %', en: 'Organic blonde · Auvergne grain · 5%' }, price: 6.9 },
        { id: 'lave', teinte: 'noire', name: { fr: 'Bière de Lave', en: 'Bière de Lave' }, desc: { fr: 'Noire · aux céréales d\'Auvergne · 7 %', en: 'Dark · Auvergne grain · 7%' }, price: 6.9 },
        { id: 'sans-alcool', teinte: 'blonde', alcool: false, name: { fr: 'Desprat sans alcool', en: 'Desprat alcohol-free' }, desc: { fr: 'Blonde · aux céréales d\'Auvergne · 0 %', en: 'Blonde · Auvergne grain · 0%' }, price: 6.9 },
      ] },
    { id: 'vins', cat: 'boissons', name: { fr: 'Vins', en: 'Wines' }, local: true, alcool: true, surPlace: true, allergens: ['sulfites'],
      desc: { fr: 'D\'Auvergne et d\'ailleurs, à la bouteille (75 cl, ou 37,5 cl).', en: 'From Auvergne and beyond, by the bottle (75 cl, or 37.5 cl).' },
      variants: [
        { id: 'boudes', teinte: 'rouge', name: { fr: 'Boudes', en: 'Boudes' }, desc: { fr: 'Rouge · Côtes d\'Auvergne AOC · 75 cl', en: 'Red · Côtes d\'Auvergne AOC · 75 cl' }, price: 20 },
        { id: 'chateaugay', teinte: 'rouge', name: { fr: 'Chateaugay', en: 'Chateaugay' }, desc: { fr: 'Rouge · Côtes d\'Auvergne AOC · 75 cl', en: 'Red · Côtes d\'Auvergne AOC · 75 cl' }, price: 17 },
        { id: 'corent', teinte: 'rose', name: { fr: 'Corent', en: 'Corent' }, desc: { fr: 'Rosé · Côtes d\'Auvergne AOC · 75 cl', en: 'Rosé · Côtes d\'Auvergne AOC · 75 cl' }, price: 20 },
        { id: 'saint-pourcain', teinte: 'blanc', name: { fr: 'Saint-Pourçain', en: 'Saint-Pourçain' }, desc: { fr: 'Blanc · Saint-Pourçain AOP · 75 cl', en: 'White · Saint-Pourçain PDO · 75 cl' }, price: 20 },
        { id: 'belle-ruche', teinte: 'rouge', name: { fr: 'Belle Ruche', en: 'Belle Ruche' }, desc: { fr: 'Rouge · Côtes du Rhône AOC · 75 cl', en: 'Red · Côtes du Rhône AOC · 75 cl' }, price: 20 },
        { id: 'belle-ruche-37', teinte: 'rouge', name: { fr: 'Belle Ruche (demi-bouteille)', en: 'Belle Ruche (half bottle)' }, desc: { fr: 'Rouge · Côtes du Rhône AOC · 37,5 cl', en: 'Red · Côtes du Rhône AOC · 37.5 cl' }, price: 12 },
        { id: 'guibon', teinte: 'rouge', name: { fr: 'Château Guibon', en: 'Château Guibon' }, desc: { fr: 'Rouge · Bordeaux AOC · 75 cl', en: 'Red · Bordeaux AOC · 75 cl' }, price: 20 },
        { id: 'vieux-chevrol', teinte: 'rouge', name: { fr: 'Château Vieux Chevrol bio', en: 'Château Vieux Chevrol (organic)' }, desc: { fr: 'Rouge · Lalande-de-Pomerol AOC · 75 cl', en: 'Red · Lalande-de-Pomerol AOC · 75 cl' }, price: 33 },
        { id: 'lascaux', teinte: 'rouge', name: { fr: 'Château de Lascaux bio', en: 'Château de Lascaux (organic)' }, desc: { fr: 'Rouge · Pic Saint-Loup, Languedoc AOC · 75 cl', en: 'Red · Pic Saint-Loup, Languedoc AOC · 75 cl' }, price: 23 },
        { id: 'charme-demoiselles', teinte: 'rose', name: { fr: 'Charme des Demoiselles', en: 'Charme des Demoiselles' }, desc: { fr: 'Rosé · Côtes de Provence AOP · 75 cl', en: 'Rosé · Côtes de Provence PDO · 75 cl' }, price: 20 },
        { id: 'charme-demoiselles-37', teinte: 'rose', name: { fr: 'Charme des Demoiselles (demi-bouteille)', en: 'Charme des Demoiselles (half bottle)' }, desc: { fr: 'Rosé · Côtes de Provence AOP · 37,5 cl', en: 'Rosé · Côtes de Provence PDO · 37.5 cl' }, price: 12 },
        { id: 'viognier', teinte: 'blanc', name: { fr: 'Viognier', en: 'Viognier' }, desc: { fr: 'Blanc · IGP Pays d\'Oc · 75 cl', en: 'White · Pays d\'Oc PGI · 75 cl' }, price: 21 },
        { id: 'villa-dria', teinte: 'blanc', name: { fr: 'Villa Dria', en: 'Villa Dria' }, desc: { fr: 'Blanc doux · Côtes de Gascogne AOC · 75 cl', en: 'Sweet white · Côtes de Gascogne AOC · 75 cl' }, price: 20 },
      ] },
    { id: 'vin-verre', cat: 'boissons', name: { fr: 'Vins au verre', en: 'Wine by the glass' }, alcool: true, surPlace: true, allergens: ['sulfites'],
      desc: { fr: 'Le verre de 12 cl.', en: 'A 12 cl glass.' },
      variants: [
        { id: 'verre-guibon', teinte: 'rouge', name: { fr: 'Château Guibon', en: 'Château Guibon' }, desc: { fr: 'Rouge · Bordeaux AOC', en: 'Red · Bordeaux AOC' }, price: 4.5 },
        { id: 'verre-lascaux', teinte: 'rouge', name: { fr: 'Château de Lascaux bio', en: 'Château de Lascaux (organic)' }, desc: { fr: 'Rouge · Pic Saint-Loup, Languedoc AOC', en: 'Red · Pic Saint-Loup, Languedoc AOC' }, price: 5 },
        { id: 'verre-demoiselles', teinte: 'rose', name: { fr: 'Charme des Demoiselles', en: 'Charme des Demoiselles' }, desc: { fr: 'Rosé · Côtes de Provence AOP', en: 'Rosé · Côtes de Provence PDO' }, price: 4.5 },
        { id: 'verre-villa-dria', teinte: 'blanc', name: { fr: 'Villa Dria', en: 'Villa Dria' }, desc: { fr: 'Blanc doux · Côtes de Gascogne AOC', en: 'Sweet white · Côtes de Gascogne AOC' }, price: 4.5 },
        { id: 'verre-saint-pourcain', teinte: 'blanc', name: { fr: 'Saint-Pourçain', en: 'Saint-Pourçain' }, desc: { fr: 'Blanc · Saint-Pourçain AOP', en: 'White · Saint-Pourçain PDO' }, price: 4.5 },
      ] },
    { id: 'aperitifs', cat: 'boissons', name: { fr: 'Apéritifs', en: 'Aperitifs' }, surPlace: true, alcool: true, compoInconnue: true,
      desc: { fr: 'Rhum, vodka, whisky, Ricard.', en: 'Rum, vodka, whisky, Ricard.' },
      variants: [
        { id: 'kir', name: { fr: 'Kir', en: 'Kir' }, desc: { fr: 'Cassis, mûre ou châtaigne · 8 cl', en: 'Blackcurrant, blackberry or chestnut · 8 cl' }, price: 5 },
        { id: 'birlou', name: { fr: 'Birlou', en: 'Birlou' }, desc: { fr: 'Châtaigne et pomme · 8 cl', en: 'Chestnut and apple · 8 cl' }, price: 5 },
        { id: 'martini', name: { fr: 'Martini', en: 'Martini' }, desc: { fr: 'Blanc ou rouge · 4 cl', en: 'White or red · 4 cl' }, price: 5 },
        { id: 'suze', name: { fr: 'Suze', en: 'Suze' }, desc: { fr: '4 cl', en: '4 cl' }, price: 5 },
        { id: 'porto', name: { fr: 'Porto', en: 'Port' }, desc: { fr: 'Rouge ou blanc · 4 cl', en: 'Red or white · 4 cl' }, price: 5 },
        { id: 'ricard-2', name: { fr: 'Ricard', en: 'Ricard' }, desc: { fr: '2 cl', en: '2 cl' }, price: 2.8 },
        { id: 'ricard-4', name: { fr: 'Ricard', en: 'Ricard' }, desc: { fr: '4 cl', en: '4 cl' }, price: 5 },
        { id: 'vodka', name: { fr: 'Vodka', en: 'Vodka' }, desc: { fr: '4 cl', en: '4 cl' }, price: 6 },
        { id: 'baby-vodka', name: { fr: 'Baby vodka', en: 'Baby vodka' }, desc: { fr: '2 cl', en: '2 cl' }, price: 3.3 },
        { id: 'whisky', name: { fr: 'Whisky', en: 'Whisky' }, desc: { fr: '4 cl', en: '4 cl' }, price: 6 },
        { id: 'baby-whisky', name: { fr: 'Baby whisky', en: 'Baby whisky' }, desc: { fr: '2 cl', en: '2 cl' }, price: 3.3 },
        { id: 'black-magic', name: { fr: 'Black Magic', en: 'Black Magic' }, desc: { fr: 'Rhum · 4 cl', en: 'Rum · 4 cl' }, price: 6 },
        { id: 'diplomatico', name: { fr: 'Diplomático', en: 'Diplomático' }, desc: { fr: 'Rhum · 4 cl', en: 'Rum · 4 cl' }, price: 6 },
        { id: 'monaco-25', name: { fr: 'Monaco', en: 'Monaco' }, desc: { fr: 'Bière, limonade, grenadine · 25 cl', en: 'Beer, lemonade, grenadine · 25 cl' }, price: 4.5 },
        { id: 'monaco-50', name: { fr: 'Monaco', en: 'Monaco' }, desc: { fr: 'Bière, limonade, grenadine · 50 cl', en: 'Beer, lemonade, grenadine · 50 cl' }, price: 8 },
      ] },
    { id: 'digestifs', cat: 'boissons', name: { fr: 'Digestifs', en: 'Digestifs' }, surPlace: true, alcool: true, compoInconnue: true,
      desc: { fr: 'Le verre de 4 cl.', en: 'A 4 cl glass.' },
      variants: [
        { id: 'verveine', name: { fr: 'Verveine', en: 'Verveine' }, price: 6 },
        { id: 'genepi', name: { fr: 'Génépi', en: 'Génépi' }, price: 6 },
        { id: 'vieille-prune', name: { fr: 'Vieille Prune', en: 'Vieille Prune' }, price: 6 },
        { id: 'get-27', name: { fr: 'Get 27', en: 'Get 27' }, price: 6 },
        { id: 'poire-williams', name: { fr: 'Poire Williams', en: 'Poire Williams' }, price: 6 },
        { id: 'pulpeuse', name: { fr: 'Pulpeuse', en: 'Pulpeuse' }, price: 6 },
        { id: 'mentheuse', name: { fr: 'Mentheuse', en: 'Mentheuse' }, price: 6 },
      ] },
    { id: 'chaudes', cat: 'boissons', name: { fr: 'Boissons chaudes', en: 'Hot drinks' }, surPlace: true,
      variants: [
        { id: 'cafe', name: { fr: 'Café', en: 'Espresso' }, price: 2 },
        { id: 'deca', name: { fr: 'Déca', en: 'Decaf' }, price: 2 },
        { id: 'cafe-double', name: { fr: 'Café double', en: 'Double espresso' }, price: 3.5 },
        { id: 'the', name: { fr: 'Thé', en: 'Tea' }, price: 3.5 },
      ] },
  ];

  BB.CATS = [
    { id: 'burgers', icon: 'i-burger', name: { fr: 'Burgers', en: 'Burgers' } },
    { id: 'viandes', icon: 'i-steak', name: { fr: 'Grillades', en: 'Grills' } },
    { id: 'salades', icon: 'i-salade', name: { fr: 'Salades', en: 'Salads' } },
    { id: 'wraps', icon: 'i-wrap', name: { fr: 'Wraps', en: 'Wraps' } },
    { id: 'enfant', icon: 'i-petiot', name: { fr: 'Enfant', en: 'Kids' } },
    { id: 'supplements', icon: 'i-plus', name: { fr: 'Suppléments', en: 'Extras' } },
    { id: 'desserts', icon: 'i-dessert', name: { fr: 'Desserts', en: 'Desserts' } },
    { id: 'boissons', icon: 'i-biere', name: { fr: 'Boissons', en: 'Drinks' } },
  ];

  /* Les photos des plats, en alternance avec leur dessin sur la carte. En attendant les packshots du restaurant :
     celles des burgers publiées sur son site actuel (provenance : tools/photos/burgers.md) ; les autres plats ont un cadre « photo à venir ». */
  BB.PHOTOS = {};
  ['mefia-te', 'bougnat', 'gourmand', 'vulcano', 'blue', 'rillac', 'salers', 'cabri', 'vegetario', 'mefiano', 'petiot']
    .forEach((id) => { BB.PHOTOS[id] = 'assets/img/photos/' + id + '.webp'; });

  /* À emporter : ni ce qui se sert sur place seulement, ni une boisson qui ne se boit qu'au restaurant */
  BB.aEmporter = (item, v) => !!item && !item.surPlace && !(v && v.surPlace) && (item.variants ? item.variants.some((x) => !x.surPlace) : item.price != null);

  /* Description d'un burger dans une langue, à partir de ses ingrédients (jamais ressaisie) */
  // traduction d'un objet { fr, en } : bb-i18n.js (dictionnaires es, zh) quand il est là ; sinon (outils) la langue ou le français
  const trL = (o, l) => (BB.trLang ? BB.trLang(o, l) : o[l] || o.fr);
  // sansGluten : des galettes de pommes de terre à la place du pain ; vege : la galette à la place du steak,
  // et plus de viande du tout (ni lard, ni chorizo : la version végétarienne en est vraiment une)
  BB.VIANDES = ['lard', 'chorizo', 'jambon'];
  BB.burgerDesc = function (b, lang, double, sansGluten, vege) {
    const ings = vege ? b.ings.filter((k) => k !== 'ouGalette' && !BB.VIANDES.includes(k)).map((k) => (k === 'steak' ? 'galette' : k)) : b.ings;
    const parts = ings.map((k) => {
      if (k === 'pain' && sansGluten) return trL({ fr: 'galettes de pommes de terre à la place du pain', en: 'potato röstis instead of the bun' }, lang);
      if (k === 'steak' && double) return trL({ fr: 'double steak haché bouchère', en: 'double butcher-style beef patty' }, lang);
      if (k === 'galette' && double) return trL({ fr: 'double galette de pommes de terre', en: 'double potato rösti' }, lang);
      return trL(I[k], lang);
    });
    // « steak, ou galette » : la virgule avant « ou » (or a, o, 或) se retire ; le chinois énumère avec « 、 » et finit par « 。 »
    const zh = lang === 'zh';
    let s = parts.join(zh ? '、' : ', ').replace(/(?:, |、)(ou |or a |o |或)/g, (m, w) => (w === '或' ? w : ' ' + w));
    s = s.charAt(0).toUpperCase() + s.slice(1) + (zh ? '。' : '.');
    return s;
  };
  BB.SIDES = SIDES;
  BB.RAW = RAW;

  /* Allergènes majeurs : ceux de la fiche du restaurant quand il l'a remplie (les burgers, le Petiot) ;
     sinon déduits de la composition (⚠ à valider par le restaurant ; pas d'invention au-delà).
     sansGluten : le burger servi entre deux galettes de pommes de terre (le gluten du pain s'en va). */
  BB.allergens = function (item, sansGluten) {
    if (item.allergenesFiche) return (item.allergens || []).filter((k) => !(sansGluten && k === 'gluten'));
    const a = new Set();
    const ings = item.ings || [];
    if (item.cat === 'burgers' || item.burger || item.cat === 'wraps') a.add('gluten');
    if (ings.some((k) => ['stn', 'bleu', 'cantal', 'salers', 'aurillac', 'chevre', 'sStn', 'sBleu', 'sCiboulette'].includes(k))) a.add('lait');
    if (ings.includes('noix')) a.add('fruitsACoque');
    const d = item.desc ? item.desc.fr : '';
    if (/Saint-Nectaire|Bleu|Cantal|chèvre|crème/i.test(d)) a.add('lait');
    if (/noix/i.test(d)) a.add('fruitsACoque'); // (les pignons ne font pas partie des 14 allergènes réglementaires)
    if (/croûtons|toasts|Galette de blé|Monaco/i.test(d)) a.add('gluten');
    if (/saumon/i.test(d)) a.add('poisson');
    (item.allergens || []).forEach((k) => a.add(k)); // desserts, bières, vins : donnés tels quels
    return [...a];
  };
  // les 14 allergènes à déclarer (règlement INCO), dans l'ordre des filtres de la carte : ceux qu'on trouve
  // dans la carte d'abord. Chacun a son icône tamponnée (#al-…, dans le sprite de index.html).
  BB.ALLERGEN_LABELS = {
    gluten: { fr: 'gluten', en: 'gluten' },
    lait: { fr: 'lait', en: 'milk' },
    oeufs: { fr: 'œufs', en: 'eggs' },
    fruitsACoque: { fr: 'fruits à coque', en: 'tree nuts' },
    poisson: { fr: 'poisson', en: 'fish' },
    sulfites: { fr: 'sulfites', en: 'sulphites' },
    moutarde: { fr: 'moutarde', en: 'mustard' },
    sesame: { fr: 'sésame', en: 'sesame' },
    soja: { fr: 'soja', en: 'soy' },
    arachides: { fr: 'arachides', en: 'peanuts' },
    celeri: { fr: 'céleri', en: 'celery' },
    crustaces: { fr: 'crustacés', en: 'crustaceans' },
    mollusques: { fr: 'mollusques', en: 'molluscs' },
    lupin: { fr: 'lupin', en: 'lupin' },
  };
  BB.ALLERGENES = Object.keys(BB.ALLERGEN_LABELS);

  /* Femme enceinte : ce qu'on déconseille d'après la composition (⚠ à valider par le restaurant).
     Lait cru, charcuterie crue (jambon sec, chorizo), poisson fumé, œufs crus ou peu cuits, alcool. */
  BB.GROSSESSE_LABELS = {
    laitCru: { fr: 'lait cru', en: 'raw milk' },
    charcuterie: { fr: 'charcuterie crue', en: 'cured meats' },
    poissonFume: { fr: 'poisson fumé', en: 'smoked fish' },
    oeufsCrus: { fr: 'œufs crus ou peu cuits', en: 'raw or soft eggs' },
    alcool: { fr: 'alcool', en: 'alcohol' },
  };
  BB.grossesse = function (item) {
    const r = [];
    const d = item.desc ? item.desc.fr : '';
    const ings = item.ings || [];
    if (item.raw) r.push('laitCru');
    if (ings.includes('jambon') || ings.includes('chorizo') || /jambon|chorizo/i.test(d)) r.push('charcuterie');
    if (/saumon fumé/i.test(d)) r.push('poissonFume');
    if (item.oeufsCrus) r.push('oeufsCrus');
    if (item.alcool) r.push('alcool');
    return r;
  };

  /* ---------- La carte de fidélité ----------
     Un point par personne et par passage : au comptoir, François scanne le QR code du client et saisit le
     nombre de couverts. Cinq cadeaux, à 3, 6, 9, 12 et 15 points (les deux derniers : des surprises, bientôt disponibles), chacun au sommet d'un puy de la chaîne parcourue
     du nord au sud (de la Louchadière au puy de Dôme, treize puys dessinés dans bb-fidelite.js). */
  BB.FIDELITE = {
    paliers: [
      { seuil: 3, puy: 'Puy de la Louchadière', cadeau: { fr: 'Un café', en: 'A coffee' }, objet: 'cafe' },
      { seuil: 6, puy: 'Puy Chopine', cadeau: { fr: 'Un demi', en: 'A half pint' }, objet: 'demi' },
      { seuil: 9, puy: 'Puy de Côme', cadeau: { fr: 'Une pinte', en: 'A pint' }, objet: 'pinte' },
      { seuil: 12, puy: 'Puy de Pariou', cadeau: { fr: 'Une surprise', en: 'A surprise' }, objet: 'surprise', bientot: true },
      { seuil: 15, puy: 'Puy de Dôme', cadeau: { fr: 'La grande surprise', en: 'The big surprise' }, objet: 'surprise', bientot: true },
    ],
  };
  // le dernier palier (la carte est complète) et le nombre de paliers atteints pour un nombre de points
  BB.fidMax = () => BB.FIDELITE.paliers[BB.FIDELITE.paliers.length - 1].seuil;
  BB.fidAtteints = (pts) => BB.FIDELITE.paliers.filter((p) => pts >= p.seuil).length;

  /* ---------- Une sélection d'avis Google réels (fiche du restaurant, relevés le 27 septembre 2026) ----------
     Reproduits tels quels (fautes comprises), avec leur note et la date de l'avis ; le nom tel qu'affiché
     par Google, raccourci à l'initiale. PROD : remplacés par l'API Google Places, en direct. */
  BB.AVIS = [
    { nom: 'Mika', note: 5, date: { fr: 'août 2026', en: 'August 2026' }, texte: "Toujours bien accueilli, on mange bien et c'est très bon.\nOn adore et recommande" },
    { nom: 'François F.', note: 5, date: { fr: 'juillet 2026', en: 'July 2026' }, texte: "Excellente cuisine,  Burgers copieux et bons. Merci à la serveuse super sympa, drôle et charmante. Dommage on a pas su son prénom!" },
    { nom: 'Axelle D.', note: 5, date: { fr: 'juin 2026', en: 'June 2026' }, texte: "Le burger gourmand fut délicieux ! C'est très rare que j'aime les frites mais j'ai adoré celles ci.\nJ'ai passé un très bon moment avec moi-même, servie par Anaïs très sympathique et à l'écoute\nJe recommande les yeux fermés ;)" },
    { nom: 'Sky_Sherco', note: 5, date: { fr: 'décembre 2025', en: 'December 2025' }, texte: "Service très rapide !\nLes Burger super bon mais aussi très copieux ! En 2025 ça fait plaisir d’en avoir pour son argent vu la taille des Burger et de leur viandes" },
    { nom: 'Sker FaLL', note: 5, date: { fr: 'novembre 2025', en: 'November 2025' }, texte: "Anomalie, expérience incroyable pour un burger frite. C'est le plus copieux que j'ai jamais eu. Frites excellente. Je vous invite à tous tester !" },
    { nom: 'Super Zouzou', note: 5, date: { fr: 'octobre 2025', en: 'October 2025' }, texte: "Chanceux les Clermontois car c'est vous qui avez le meilleur burger. Qualité exceptionnelle des ingrédients, plat généreux bon rapport qualité prix. Un grand professionnalisme pour toute l'équipe...Bravo et cette sauce au bleu un régal." },
    { nom: 'Jules R.', note: 5, date: { fr: '2025', en: '2025' }, texte: "Les burgers étaient savoureux, préparés avec des produits de qualité et servis en portions généreuses.\nLes frites maison étaient excellentes.\nLes desserts, quant à eux, étaient un vrai régal.\nLe service était attentionné et l’ambiance très plaisante.\nJe recommande vivement ce restaurant, sans doute l’un des meilleurs de Clermont." },
  ];
})();
