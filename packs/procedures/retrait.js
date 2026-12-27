// Procédure de retrait stockée comme donnée: modifiable sans toucher au code.
export const PROCEDURE_RETRAIT_QC = {
  id: "retrait_vente_qc", version: 1,
  communes: [
    "Confirmer la vente (paiement reçu ou remise effectuée) et noter le prix final.",
    "Répondre aux acheteurs en attente (article vendu).",
  ],
  parPlateforme: {
    facebook: ["Marquer l'article comme vendu (les personnes qui ont écrit sont avisées).", "Supprimer l'annonce si nécessaire: la suppression n'est plus offerte une fois l'article marqué vendu."],
    kijiji: ["Supprimer l'annonce (ne pas seulement l'archiver)."],
    lespac: ["Retirer l'annonce depuis votre compte."],
    ebay: ["Terminer l'annonce depuis Seller Hub."],
  },
  cloture: ["Cocher chaque plateforme dans l'application: l'article n'est fermé que lorsque toutes sont retirées."],
};

export function genererListeRetrait(article, procedure = PROCEDURE_RETRAIT_QC) {
  const taches = procedure.communes.map((etape) => ({ plateforme: null, etape, lien: null }));
  for (const p of article.annoncesActives) {
    for (const etape of procedure.parPlateforme[p] ?? ["Retirer l'annonce depuis votre compte."])
      taches.push({ plateforme: p, etape, lien: article.annonces[p].lien });
  }
  for (const etape of procedure.cloture) taches.push({ plateforme: null, etape, lien: null });
  return taches;
}
