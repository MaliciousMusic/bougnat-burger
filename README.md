# Bougnat Burger — maquette du site-appli

Le site pensé comme une petite appli de téléphone : un écran, des onglets en bas, pas de long scroll.
HTML/CSS/JS sans framework ni build : ça s'ouvre tel quel (double-clic sur `index.html`) et s'héberge n'importe où.

Direction artistique choisie le 27 septembre 2026 : **l'affiche d'Auvergne, la nuit tombée**. Fond charbon (brun-noir, jamais gris), texte crème, **le vert du logo** en signature (boutons, prix, onglet actif), titres en **Shrikhand**. Deux motifs tirés du lieu : **le hublot** (la fenêtre ronde à jante verte de la salle : accès rapides, enseigne des horaires, salle, fermeture du film) et **la ligne des Puys** (le puy de Dôme et son antenne, relevés sur photo : pied de la barre d'onglets avec son liseré vert pomme, soulignés des titres ; le bas du film est découpé par une chaîne de dômes plus simple). Icônes et « frites maison » façon tampon encreur. La mascotte : **le bougnat** (l'Auvergnat de Paris, casquette et moustache), héros du film de l'accueil.

**Presque pas de photos**, tout est recréé (logo vectorisé, salle peinte en vectoriel, film et plats dessinés et animés). Exception demandée le 29 octobre 2026 : sur la carte, chaque plat alterne entre son dessin et sa photo (« packshot »). En attendant ceux du restaurant, les burgers prennent les photos de son site actuel (provenance : `tools/photos/burgers.md`) ; les autres plats ont un cadre « photo à venir ». Autre exception, à une exception près : le hublot de « Nous » fait défiler des photos publiées par le restaurant lui-même sur sa fiche Google (provenance : `tools/photos/proprietaire.md`).

## Lancer en local

```bash
python tools/dev-server.py
```

Puis http://localhost:5188 (serveur sans cache). Un double-clic sur `index.html` marche aussi. Paramètres utiles :

| Adresse | Effet |
|---|---|
| `?intro` | rejoue l'ouverture (elle ne passe qu'une fois par session) |
| `?font=ultra` · `?font=alfa` · `?font=holtwood` · `?font=bagel` | compare d'autres polices pour les mots de l'ouverture (Shrikhand par défaut) |
| `?lang=en` · `?lang=es` · `?lang=zh` | force l'anglais, l'espagnol ou le chinois (sinon : le choix mémorisé, puis les langues du téléphone, sinon l'anglais) |
| `lab/histoire.html` (`?t=`, `?plan=`) · `lab/bougnat-dessin.html` · `lab/burger.html` | labos du film (plan par plan), du personnage et des burgers dessinés |
| `lab/sons.html` | tous les sons et toutes les vibrations, un bouton chacun, le logo sonore en tête |

## Ce qu'il y a dedans

| Onglet | Contenu |
|---|---|
| **Ouverture** | Leur logo : le volcan vert peint au pinceau et son contour blanc, vectorisés tels quels, dans un hublot à jante verte, la chaîne des Puys au pied de l'écran. Le vert se peint d'un coup de pinceau, puis le contour ; « BOUGNAT » et « BURGER » s'enroulent autour, déjà pleins, en blanc crème du début à la fin (Shrikhand). « Entrer » (le geste qui autorise le son) : les lettres sautent une à une, chacune sur sa lame de marimba, puis la clochette de la porte, la salle et le logo sonore ; un reflet traverse le volcan. Son coupé : elle part toute seule. |
| **Accueil** | L'enseigne des horaires en haut (un petit hublot qui passe à la nuit quand c'est fermé, un voyant vert qui bat quand c'est ouvert ; à l'heure de Paris : « Ouvert · jusqu'à 22h », « Ce soir dès 18h30 », « Fermé · ouvre mercredi à 11h30 ») qui se déplie sur la semaine. Le petit film, « Le bougnat s'est trompé de sac » (31 s, 17 plans, en boucle) : dans l'avion au-dessus des Puys, il prend le sac à emporter au lieu du parachute, saute, tire la poignée… et un menu s'envole. Il rattrape burger, frites et bière, mange tout, devient costaud, s'écrase dans un nuage de fumée, se relève indemne, remet sa casquette et croque une dernière frite. Dessiné et animé en SVG dans le navigateur, avec sa bande-son (de vrais bruits, voir « Le son »). Accès rapides : Réserver · Commander · Appeler · Itinéraire. Les incontournables. La note Google. Puis, en descendant, **« Nous »** (la nuit sur les banquettes vertes) : l'histoire des bougnats, la salle vue par son hublot (peinte en vectoriel d'après une photo, jamais la photo elle-même), ce qu'il y a dans le pain (4 AOP, steak haché bouchère, frites maison, bières du coin), une fenêtre sur les avis Google (une sélection d'avis réels, tels quels et datés, qu'on fait glisser), le diaporama des photos du restaurant dans le hublot, l'adresse, l'itinéraire, les réseaux, les mentions légales. |
| **Carte** | Une seule source pour le français et l'anglais (`js/bb-data.js`) : plus de carte anglaise ressaisie à la main. Rubriques collantes, puces qui y mènent. Chaque plat a sa vignette toute prête (une image cuite d'avance) qui flotte doucement ; dans la fiche, il se compose en pseudo-3D sous vos yeux, puis s'ouvre « en éclaté ». Sous les rubriques, les **filtres** : femme enceinte et les 14 allergènes ; ce qui ne convient pas passe à 20 %, son symbole en gros au centre (« ? » quand la composition n'est pas détaillée). Fiche : « Ti' » ou double, steak ou galette, description recalculée depuis les ingrédients, tampon « frites maison », lait cru, allergènes déduits (à confirmer), quantité, ajout au sac. |
| **Commander** | À emporter : burgers, grillades, salades, wraps, menu enfant, tels qu'à la carte (pas de supplément ni de modification ; option sans gluten des burgers : des galettes de pommes de terre à la place du pain), et en boissons seulement les canettes et les bières en bouteille (le choix se fait dans la fiche ; mention alcool et vente interdite aux mineurs). Desserts, vins, apéritifs, boissons chaudes et suppléments : sur place, prix affichés. Pas de retrait le vendredi ni le samedi soir ; une commande est prête 30 minutes après ; au-delà de 4 commandes en cours en cuisine, il faut appeler (`BB.INFO.emporter`), le sac, les créneaux de retrait (aujourd'hui, sinon le prochain jour d'ouverture), prénom et téléphone, un mot pour la cuisine (allergies), paiement **simulé**, ticket tamponné avec numéro de commande. En livraison : Uber Eats, Deliveroo, Raboule. |
| **Réserver** | Jours d'ouverture sur deux semaines, midi ou soir, heures de leur module actuel, couverts, prénom, téléphone : demande **simulée**. À partir de 10 couverts, un bouton « Appeler pour confirmer » remplace la demande en ligne. |
| **Fidélité** | La chaîne des Puys parcourue du nord au sud, de la Louchadière au puy de Dôme : les cinq puys à cadeau, peints comme l'ouverture (`assets/img/puys/chaine.svg`, généré par `tools/puys/fidelite.py` : profils réels, la Louchadière égueulée, le dôme de Chopine, le grand cône boisé de Côme, Pariou et son cratère, le puy de Dôme relevé sur photo ; les bois peints avec le grain de la peinture de l'ouverture, puis vectorisés de la même façon). Le bougnat marche sur leur crête ; les noms reliés aux sommets par de fins tirets, comme sur une table d'orientation ; la bande glisse et suit le bougnat. Cinq puys portent un cadeau : un café (1 point, la Louchadière), un demi (3, Chopine), une pinte (6, Côme), le mug (9, Pariou), le t-shirt (12, puy de Dôme). Un point par personne et par venue : le client crée sa carte (prénom, nom, téléphone) et montre son QR code au comptoir ; François le scanne et saisit le nombre de personnes dans le **comptoir** (dépôt privé, voir plus bas). Maquette : la carte reste dans le navigateur et des boutons simulent aussi les passages. |

### Le comptoir : le panneau de François (dépôt privé à part)

Le comptoir (commandes et impression Bluetooth en cuisine, réservations, fidélité, réglages de la carte, SMS aux clients) vit dans un **dépôt privé**, `MaliciousMusic/bougnat-comptoir`, et se publie à part, derrière Cloudflare Access : rien de lui n'est dans ce dépôt public. Son README décrit les onglets, son DEPLOIEMENT.md la mise en ligne.

Le site et le comptoir partagent deux portes d'entrée, écrites ici : `BB.restoApi` (`js/bb-resto-api.js` : commandes, réservations, réglages de la carte, pause, SMS) et `BB.fidApi` (`js/bb-fid-api.js` : cartes de fidélité). Le comptoir en garde une copie (`node outils/synchro.mjs` de son côté, après un changement ici). En développement, on range le comptoir dans `comptoir/` (ignoré par ce dépôt) : `tools/dev-server.py` sert alors le site et le comptoir à la même adresse (`/` et `/comptoir/`), donc avec le même `localStorage` : une commande passée sur le site sonne au comptoir. Le QR code de la carte de fidélité mène au comptoir : son adresse se règle dans `BB.INFO.comptoir` (`js/bb-data.js`).

Le retour en arrière (geste du bord de l'écran, bouton retour) ferme d'abord la fiche ouverte, puis revient à l'onglet précédent, et finit à l'accueil. L'appli installée sur iPhone n'a pas ce geste : elle le refait, depuis le bord gauche ou droit (`?geste` pour l'essayer dans un navigateur).

```
index.html              tout le contenu (lisible par Google et les IA, même sans JS) + icônes dessinées (sprite SVG)
css/bougnat.css         l'identité : charbon, crème, vert du logo ; hublots, ligne des Puys, tampons
js/bb-core.js           hasard seedé, bruit simplex, maths, couleurs, SVG, stockage, sons (BB.sfx) et vibrations (BB.haptic)
js/bb-anim.js           les apparitions : ça monte en fondu, les hublots s'ouvrent, les prix se tamponnent
js/bb-data.js           LA source : infos du restaurant, horaires, carte FR/EN, prix, allergènes déduits
js/bb-i18n.js           français (dans le HTML) / anglais (dictionnaire) ; langue du téléphone, jamais l'IP
js/bb-logo.js           le volcan du logo officiel, vectorisé (généré par tools/logo/)
js/bb-splash.js         l'ouverture : leur logo sur l'écusson, les mots enroulés
js/bb-hours.js          l'ardoise des horaires
js/bb-carte.js          la carte, la fiche d'un plat
js/bb-bake.js           les textures des ingrédients, calculées dans le navigateur (Web Workers, cache IndexedDB)
js/bb-burger.js         les burgers en éclaté qui se composent (pseudo-3D, textures réalistes, un calque par couche)
js/bb-vignettes.js      les vignettes toutes prêtes de la carte (assets/img/vignettes/, générées par tools/render-vignettes.mjs)
js/bb-plat.js           les autres plats dessinés de la même façon (viandes, salades, wraps…)
js/bb-avis.js           la fenêtre des avis Google et le diaporama du hublot de « Nous » (en bas de l'accueil)
js/bb-qr.js             un QR code dessiné dans la page, sans bibliothèque (vérifié par tools/qr-test.mjs)
js/bb-fid-api.js        les cartes de fidélité : une seule porte d'entrée (maquette : le navigateur ; PROD : le serveur)
js/bb-fidelite.js       la carte de fidélité : les Puys, le bougnat qui marche, l'inscription, le QR code, les paliers
js/bb-resto-api.js      le restaurant : commandes, réservations, réglages de la carte, pause, SMS (maquette : le navigateur ; PROD : le serveur)
js/bb-shop.js           le sac, le retrait, la livraison
js/bb-resa.js           la réservation
js/bb-app.js            onglets (Accueil, Carte, Commander, Réserver, Fidélité), feuilles, son, langue, film, QR sur ordinateur
js/film/bb-histoire.js  le film de l'accueil : les 17 plans, les décors, les objets, les effets (PLANS, EVENTS)
js/film/bb-riso.js      l'impression risographie du film et de la carte de fidélité : trois encres Riso (bleu, vert, orange) sur papier crème, trame, repérage qui saute, 12 images/s (lab/styles/ : les cinq directions proposées)
js/film/bb-bougnat-dessin.js  le bougnat : vues de profil, de dos et de face, poses, mains, bretelles, cordon
js/bb-film-sound.js     la bande-son du film (événements → sons de la palette)
css/puys.css            les masques de la chaîne (générés par tools/puys/build.py)
tools/build-menu.mjs    carte HTML statique + JSON-LD (Menu, FAQPage) + llms.txt et llms-full.txt, depuis bb-data.js et la FAQ de index.html
tools/logo/             vectorisation du logo officiel (vectorize_logo.py) et des marques : icône, favicon, écusson (make_marks.py)
tools/salle/            la salle peinte en vectoriel (facettes à dégradés)
tools/puys/             le puy de Dôme relevé sur photo (trace.py), les masques de la chaîne et le paysage de l'ouverture
tools/tampon/           le tampon « frites maison » de la fiche (dessin généré dans bb-carte.js ; encre blanche, un tampon en bois vient l'apposer)
js/i18n/bb-lang-es.js   l'espagnol ; bb-lang-zh.js le chinois simplifié (interface par clé, données : texte français → traduction)
tools/i18n/             extraire.mjs (tous les textes à traduire → source.json) et verifier.mjs (rien d'oublié, variables et balises intactes)
tools/fetch-fonts.py    polices hébergées sur le site (css/fonts.css + assets/fonts/)
tools/render-icons.mjs  l'icône de l'appli : leur logo, « BOUGNAT » et « BURGER » en blanc sur fond marron (PNG + assets/logo/icone-app.svg)
tools/render-vignettes.mjs  les vignettes de la carte, cuites par le moteur 3D puis figées en WebP
tools/render-og.mjs     image de partage (assets/img/og-bougnat.png)
assets/img/hublot-ciel.svg  le couchant d'affiche sur les Puys, au fond de chaque hublot
tools/dev-server.py     serveur local sans cache
tools/audio/            la palette sonore : fetch_sources.py (sources CC0), build.py (Pedalboard → assets/audio/), SOURCES.md
assets/audio/           les deux sprites (ui, cuisine) en Opus et en AAC, et sons.json (où commence chaque son)
tools/set-domain.mjs    mettre le vrai domaine partout (--prod : ouvrir l'indexation)
tools/bump.mjs          estampiller CSS et JS avant chaque publication (cache GitHub Pages)
```

Après une modification de la carte ou des questions fréquentes : `node tools/build-menu.mjs` (il signale un prix de la FAQ qui ne serait plus celui de la carte) ; d'un plat dessiné ou d'une texture : `node tools/render-vignettes.mjs`.

## À confirmer avec le restaurant

- **Prix et compositions** : repris de leur carte papier (octobre 2026) : burgers, double (+5 € steak, +3 € galette), grillades, salades, wraps, menu enfant, suppléments, boissons, bières et vins. **Sans gluten** : prix identique supposé, à confirmer.
- **Carré d'Aurillac** : leur carte écrit « AOP », ce n'en est pas une. La maquette ne le dit pas.
- **Desserts** : absents de la carte papier reçue ; les prix de la maquette viennent de leur carte Raboule/CoopCycle (27 septembre 2026). Ils ne sont plus à emporter.
- **Allergènes** : burgers et menu enfant d'après leur fiche « Informations destinées aux personnes allergiques » (gluten, œufs, lait, moutarde, sésame ; fruits à coque selon le burger) ; les autres plats restent déduits de la composition. Canettes : à confirmer quelles boissons existent en canette (Coca, Coca Cherry, Coca Zéro, Sprite, Perrier pour l'instant).
- **E-mail** : le site affiche bougnatburger@hotmail.fr, leurs mentions légales contact@bougnatburger.fr.
- **Mentions légales** : capital, TVA, directeur de la publication (le gérant), hébergeur de production.
- **Nom de domaine** : aujourd'hui au nom d'« ELTEG SAS » ; à transférer au nom de CHABAILLE.
- **Logo** : vectorisé depuis leur site ; demander le fichier source (vectoriel) pour la version finale.

## Le son

Une identité sonore produite d'avance, pas synthétisée dans la page : **de vrais enregistrements**, tous passés dans la même chaîne d'effets et la même salle, pour qu'on entende une seule famille.

- **L'instrument : l'accordéon musette.** Le bal musette est né chez les bougnats de Paris (rue de Lappe : la cabrette auvergnate, puis l'accordéon). Chaque note a trois anches, une juste, une un peu haute, une un peu basse : le « mouillé » qui bat du musette. Il chante ce qui compte (le logo, « c'est bon », « eh non », un cadeau). Les petits gestes (onglets, lettres de l'ouverture, plus et moins) sont sur le **marimba**, le bois du comptoir.
- **Le logo sonore** (`logo`, 1,4 s) : « Bou-gnat Bur-ger », court-long, court-LONG (sol, do, mi, sol), le marimba sur chaque attaque, l'accord de basse sous la dernière note. Quand la commande part. À l'ouverture (`entree`) : la clochette de la porte du bistrot, la salle qui parle, puis le logo.
- **Les bruits** : un toc de phalange sur le comptoir (tout bouton), le tampon en bois, le sac en papier kraft, la sonnette du passe (réservé, prêt), la craie de l'ardoise, le bouchon ; et dans la fiche, le plat qui se monte : pain, steak qui grésille sur la plancha, fromage, salade, tomate, sauce, assiette, verre, noix, couteau, bière qui coule, mousse. 2 ou 3 prises pour les sons fréquents, une au hasard, hauteur (±30 cents) et niveau (±1,5 dB) qui varient un peu : jamais deux fois le même.
- **La chaîne** (`tools/audio/build.py`, [Pedalboard](https://github.com/spotify/pedalboard) de Spotify) : coupe-bas à 150 Hz, un peu de chaleur, l'aigu adouci, compression douce, **convolution avec la réponse impulsionnelle d'une vraie pièce** raccourcie à la taille d'un bistrot, limiteur ; puis le niveau perçu : -17 LUFS pour le logo, -18 à -21 pour les réponses (sonnette, tampon, sac), -22 à -28 pour les petits gestes et la cuisine ; crête vraie ≤ -1 dBTP. Pas de plugin VST3 tiers sur la machine de fabrication : les effets intégrés de Pedalboard.
- **Les sources** : toutes **CC0** (Freesound et la bibliothèque VCSL), auteur et adresse de chacune dans `tools/audio/SOURCES.md`. `python -I tools/audio/fetch_sources.py` les rapatrie dans `tools/audio/source/` (ignoré par git ; la licence est revérifiée sur chaque page, tout ce qui n'est pas CC0 est écarté), `python -I tools/audio/build.py` refait tout (Python 3.11 : `python -m venv tools/audio/_work/venv` puis `pip install pedalboard numpy scipy soundfile pyloudnorm` ; ffmpeg).
- **Livraison** : deux sprites mono, `ui` (l'appli, 23 s) et `cuisine` (les plats et le film, 26 s), en Opus 40 kb/s (`.ogg` : Chrome, Firefox, Android ; 245 Ko les deux) et en AAC (`.m4a` : Safari et iPhone, 317 Ko) ; un téléphone n'en télécharge qu'un. Noms à empreinte (cache long possible). **Rien avant le premier geste** : au premier toucher, `sons.json` et le sprite `ui` (≈ 125 Ko), puis `cuisine` au calme ; seule exception, quand l'ouverture attend « Entrer », les octets du sprite `ui` sont pris une fois la page chargée (rien n'est décodé avant le geste). Le léger décalage du décodeur AAC est mesuré et corrigé à la lecture. En `file://`, pas de son (le navigateur refuse la lecture des fichiers) : passer par `tools/dev-server.py`.
- **Les vibrations** (`BB.haptic`) : les sons déclenchent les leurs, seulement pendant un vrai geste : onglet, touche, plus/moins → `tick` ; ajout au sac → `add` ; tampon → `stamp` ; refus → `error` ; sonnette, logo, « c'est bon » → `success` ; cadeau débloqué → `cadeau` ; commande prête → `pret`. Android : l'API Vibration, impulsions de 8 à 60 ms. iPhone (iOS 18 et plus) : pas d'API ; un interrupteur `<input type="checkbox" switch>` caché, basculé pendant le geste, fait faire au système son petit « tic » (un tic par bascule : les motifs deviennent des tics espacés). Réglage mémorisé `BB.haptic.on` (actif par défaut, indépendant du son ; pas encore de bouton dans l'appli). `BB.vibrate()` passe par là.
- Le bouton son de la barre du haut coupe tout ; les sons suivent le mode silencieux de l'iPhone (`audioSession` « ambient »). Tout s'écoute dans `lab/sons.html`.

## Fluidité (téléphones modestes compris)

- la carte et l'accueil affichent des vignettes toutes prêtes (WebP) : rien à calculer en faisant défiler ; elles flottent sur le compositeur, et seulement à l'écran ;
- le moteur 3D (textures, burgers, plats) n'est chargé que pour les fiches : quand on s'arrête sur la carte, ou dès qu'on touche un plat ;
- dans la fiche, chaque couche est un calque que le processeur graphique déplace sans rien repeindre ; pendant les temps immobiles du cycle, plus aucune image n'est calculée ; la fiche glisse d'abord avec sa vignette, le plat se monte ensuite ;
- un onglet jamais ouvert n'est pas mis en page ; les pastilles des vignettes n'ont pas de filtre d'encre ;
- mesures (Chrome, processeur ralenti ×4, écran de téléphone) : carte au repos 88 % → 3 % d'occupation ; défilement de la carte ~30 → 50–60 images/s ; fiche ouverte 98 % → 45 % d'occupation, 0 % pendant les temps immobiles ; première vignette 10–11 s → 2,5 s.

## Passer en production

1. **Hébergement statique** (Netlify, Cloudflare Pages…) + le domaine ; `node tools/set-domain.mjs https://www.bougnatburger.fr --prod` : l'adresse partout, la balise robots passe à `index, follow`, llms.txt perd sa mention de maquette. Puis la check-list SEO ci-dessous.
2. **Paiement** : une fonction serveur `/api/checkout` crée la session Stripe Checkout, prix recalculés côté serveur ; webhook → la commande part en cuisine (tablette ou imprimante) et un SMS confirme au client.
3. **Réservations** : back-office simple (ou branchement sur leur outil) ; confirmation par SMS.
4. **Livraison sans plateforme** : commande dans l'appli, course confiée à **Uber Direct** (la livraison d'Uber en marque blanche, par API, disponible en France) ou à la coopérative de coursiers locale (Raboule / CoopCycle). Le restaurant garde son client et ses prix, et paie la course au lieu d'une commission d'environ 30 %. Commander « à travers » l'appli Uber Eats elle-même n'est pas possible : son API sert à recevoir les commandes dans la caisse, pas à en passer.
5. **Avis Google en direct** (API Places) à la place de la sélection figée, avec l'attribution Google.
6. **Légal** : CGV pour la vente en ligne, politique de confidentialité validée.
7. **Sécurité** : publier seulement ce qui sert au site (pas `tools/`, `lab/` ni ce README) ; `_headers` pose les en-têtes (CSP, interdiction d'être mis dans un cadre, HSTS, permissions) que GitHub Pages ne sait pas poser (la page porte déjà sa CSP en `<meta>`). Le serveur ne croit jamais le navigateur : prix recalculés, quantités, créneaux et capacités revérifiés, limites par IP et par numéro, jetons secrets pour suivre une commande ou lire une carte de fidélité, durées de conservation RGPD ; tout est écrit en tête de `js/bb-resto-api.js` et `js/bb-fid-api.js`. Le comptoir : son DEPLOIEMENT.md, § 6.

## SEO local, accessibilité et IA

Les recherches visées (français d'abord) : « burger Clermont-Ferrand », « restaurant burger Clermont », « burger auvergnat », « burger Saint-Nectaire », « burger sans gluten / végétarien Clermont », « burger à emporter Clermont-Ferrand », « restaurant ouvert samedi soir Clermont », « frites maison », « bière artisanale Auvergne », « restaurant près de la place de Jaude » ; et leurs équivalents anglais et espagnols pour les touristes. Chacune a sa phrase dans la page, dite simplement : le titre, la description, le sur-titre « Burgers · Clermont-Ferrand », le bloc « Ce qu'il y a dans le pain », la carte, et surtout les **questions fréquentes**.

En place :
- titre « Restaurant de burgers auvergnats à Clermont-Ferrand », description (place de Jaude, AOP, frites maison, bières d'Auvergne, sans gluten, végétarien), Open Graph et Twitter complets (image et son texte, adresse `restaurant:contact_info`) ; textes alternatifs des photos situés (« boulevard Léon-Malfreyt à Clermont-Ferrand ») ;
- quatre langues (FR dans le HTML, EN, ES, ZH par JS) avec `hreflang` et le sitemap qui les déclare ; titre, description et **canonique** suivent la langue (`?lang=en` se déclare lui-même canonique). Les robots (Googlebot, Bingbot, assistants IA, aperçus de liens) qui lisent l'adresse sans `?lang=` voient le français : sinon Googlebot, réglé en anglais, aurait indexé la page française en anglais ;
- **questions fréquentes** en bas de « Nous » (`#faq`, onze volets `<details>`, lisibles sans JS ; un lien y mène depuis le bas de la carte) : adresse et accès, horaires (samedi soir), à emporter (pas le vendredi ni le samedi soir, prêt en 30 min, au-delà de 4 commandes on appelle), sans gluten, végétarien, fromages au lait cru et grossesse, frites maison, bières d'Auvergne, prix, réservation (10 personnes et plus au téléphone), fidélité. Rien que des faits de `js/bb-data.js` et de ce README ; l'accès (place de Jaude à quelques minutes, tram A arrêt Jaude, jardin Lecoq, musée Bargoin) relevé sur OpenStreetMap ; pas de parking cité (rien de vérifiable du côté du restaurant). Traduites en EN, ES, ZH ;
- JSON-LD : `Restaurant` (raison sociale et SIRET, description, horaires, géo, `areaServed`, terrasse, photos du restaurant, `hasMenu`, actions « Réserver » et « Commander à emporter »), `WebSite`, `Menu` généré (végétarien seulement pour le Vegetario, sans gluten pour chaque burger), `FAQPage` généré depuis la section visible (mêmes mots). **Pas d'`aggregateRating`** : la note vient de Google, et Google exclut les avis « auto-servis » (une note affichée sur le site de l'établissement lui-même, widget Google compris) et les notes reprises d'un autre site. Pas de `BreadcrumbList` : une seule page. Les résultats enrichis FAQ ne s'affichent plus chez Google que pour les sites officiels de l'État et de santé : le `FAQPage` sert surtout aux assistants IA et à Bing ;
- GEO (être cité par ChatGPT, Perplexity, les AI Overviews de Google) : `llms.txt` court et citable (l'essentiel en phrases-faits : qui, où, quand, combien, régimes, accès), les questions fréquentes, des résumés EN/ES/ZH, et `llms-full.txt` (la carte complète avec les prix, allergènes, fidélité) ; les deux sont générés par `tools/build-menu.mjs` et annoncés dans le `<head>` ; mêmes nom, adresse et téléphone partout (page, JSON-LD, llms, mentions légales) ;
- `robots.txt` ouvert à tous, et nommément aux robots des assistants (OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Google-Extended, Applebot(-Extended), Bingbot, DuckAssistBot, MistralAI-User, Meta-ExternalAgent, CCBot), `tools/` et `lab/` fermés ; sitemap avec les quatre langues et les photos du restaurant (les mentions légales, en noindex, n'y sont plus) ;
- **maquette** : la page reste en `noindex, nofollow` (balise robots de `index.html`) tant que commandes et paiements sont fictifs. Sur GitHub Pages, `robots.txt` n'est de toute façon pas lu (il doit être à la racine du domaine) ; le noindex suffit. `node tools/set-domain.mjs https://www.bougnatburger.fr --prod` lève tout d'un coup ;
- manifest ;
- accessibilité : lien d'évitement, un seul `h1`, contrôles tous nommés, vrais boutons radio pour les choix, annonces `aria-live` (couverts, groupe), cibles tactiles d'au moins 24 px, focus visible, `lang` sur chaque nom de langue ; audit : 0 problème relevé.
À la mise en ligne (dans cet ordre) :
1. `node tools/set-domain.mjs https://www.bougnatburger.fr --prod` puis `node tools/bump.mjs` ; vérifier la page avec le [test des résultats enrichis](https://search.google.com/test/rich-results) et le [validateur schema.org](https://validator.schema.org/).
2. **Google Search Console** : valider le domaine (enregistrement DNS), envoyer `sitemap.xml`, demander l'indexation de la page et de `?lang=en`. **Bing Webmaster Tools** : importer depuis la Search Console, envoyer le sitemap, activer IndexNow si l'hébergeur le propose (Bing nourrit Copilot et une partie de ChatGPT).
3. **Fiche Google (Google Business Profile)** : exactement les mêmes nom (« Bougnat Burger »), adresse (10 boulevard Léon-Malfreyt, 63000 Clermont-Ferrand), téléphone (07 60 12 00 63) et horaires que le site ; site web = le nouveau domaine ; liens « Réserver » et « Commander » vers `#reserver` et `#commander` ; catégorie principale « Restaurant de hamburgers », secondaires (restaurant, bar à bières…) ; attributs (terrasse, à emporter, options végétariennes) ; photos récentes ; menu ; questions-réponses reprises de la FAQ. Choisir une seule adresse e-mail (bougnatburger@hotmail.fr ou contact@bougnatburger.fr) et la mettre partout.
4. Les mêmes nom, adresse, téléphone sur Apple Plans (Apple Business Connect), Bing Places, OpenStreetMap, Facebook, Instagram, TripAdvisor, TheFork le cas échéant, Uber Eats, Deliveroo, Raboule. Ce sont ces fiches que les assistants IA recoupent.
5. **Avis** : demander l'avis au bon moment (le ticket, la carte de fidélité, un SMS après la commande pour ceux qui l'ont accepté), avec le lien direct `BB.INFO.google.review` ; répondre à tous, bons et moins bons ; jamais d'avis contre cadeau (interdit par Google et par la loi). Les avis qui citent « Saint-Nectaire », « frites maison », « sans gluten » nourrissent les recherches longues mieux que n'importe quelle page.
6. Ensuite, tous les mois : la Search Console (requêtes qui montent, pages exclues), la fiche Google (questions, photos), et `node tools/build-menu.mjs` après chaque changement de carte.
