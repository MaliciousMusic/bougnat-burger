// Les pages thématiques (une intention de recherche chacune), écrites par tools/build-pages.mjs.
// Partagé par build-pages (les pages, le sitemap), build-menu (llms.txt) et bump (l'estampille des CSS).
export const PAGES = [
  { slug: 'carte', nav: 'La carte et les prix', court: 'Carte et prix' },
  { slug: 'burger-auvergnat-saint-nectaire', nav: 'Le burger auvergnat : Saint-Nectaire, Bleu, Cantal, Salers', court: 'Burger auvergnat' },
  { slug: 'burger-sans-gluten-clermont-ferrand', nav: 'Burgers sans gluten à Clermont-Ferrand', court: 'Sans gluten' },
  { slug: 'burger-vegetarien-clermont-ferrand', nav: 'Burgers végétariens à Clermont-Ferrand', court: 'Végétarien' },
  { slug: 'burger-a-emporter-livraison-clermont-ferrand', nav: 'Burgers à emporter et en livraison à Clermont-Ferrand', court: 'À emporter et livraison' },
];
