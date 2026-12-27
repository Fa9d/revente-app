// Barèmes de frais pour un vendeur au Québec (relevés de décembre 2026). Chaque ligne indique si elle est vérifiée.
// Pour corriger un barème: modifiez la ligne, puis lancez les tests. Montants en cents, taux décimaux.
export const DATE_RELEVE = "2026-12-26";
export const PLATEFORMES_FRAIS = {
  facebook: { nom: "Facebook Marketplace", mode: "local", verifie: true, note: "Gratuit en main propre; expédition avec paiement Facebook non offerte au Canada (sources tierces)." },
  kijiji: { nom: "Kijiji", mode: "local", verifie: true, note: "Aucune commission sur les ventes courantes; frais dans certaines catégories (véhicules, emplois, services, immobilier). Ne pas automatiser sans autorisation." },
  lespac: { nom: "LesPAC", mode: "local", verifie: false, note: "Barème non vérifié: saisir les frais réels si vous payez des annonces." },
  poshmark: { nom: "Poshmark Canada", mode: "etiquette_acheteur", commissionPct: 0.20, seuilCents: 2000, fraisSousSeuilCents: 395, taxesSurFrais: true, verifie: true, note: "Barème officiel: 3,95 $ sous 20 $, 20 % dès 20 $, TPS/TVQ sur la commission, annonce minimale 5 $." },
  ebay: { nom: "eBay.ca", mode: "vendeur_expedie", commissionPct: 0.136, commissionSurExpedition: true, fraisCommandeCents: 40, taxesSurFrais: true, verifie: false, note: "13,6 % du total plus 0,30 $ (10 $ ou moins) ou 0,40 $ par commande (0,40 $ retenu); sources tierces." },
  depop: { nom: "Depop", mode: "vendeur_expedie", commissionPct: 0.10, commissionSurExpedition: true, traitementPct: 0.029, traitementFixeCents: 30, taxesSurFrais: true, verifie: true, note: "10 % + environ 2,9 % + 0,30 $ (deux sources tierces)." },
  etsy: { nom: "Etsy", mode: "vendeur_expedie", commissionPct: 0.065, commissionSurExpedition: true, traitementPct: 0.03, traitementFixeCents: 25, reglementairePct: 0.005, inscriptionCents: 28, taxesSurFrais: true, verifie: true, note: "Politique Etsy: 6,5 %, traitement 3 % + 0,25 $, réglementaire 0,50 %, inscription 0,20 $ US." },
  shopify: { nom: "Shopify (boutique)", mode: "vendeur_expedie", commissionSurExpedition: false, traitementPct: 0.029, traitementFixeCents: 30, verifie: false, note: "Non étudié: abonnement et frais de paiement selon votre forfait." },
};
