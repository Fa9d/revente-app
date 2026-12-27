// ProcÃ©dure de retrait stockÃ©e comme donnÃ©e: modifiable sans toucher au code.
export const PROCEDURE_RETRAIT_QC = {
  id: "retrait_vente_qc", version: 1,
  communes: [
    "Confirmer la vente (paiement reÃ§u ou remise effectuÃ©e) et noter le prix final.",
    "RÃ©pondre aux acheteurs en attente (article vendu).",
  ],
  parPlateforme: {
    facebook: ["Marquer l'article comme vendu (les personnes qui ont Ã©crit sont avisÃ©es).", "Supprimer l'annonce si nÃ©cessaire: la suppression n'est plus offerte une fois l'article marquÃ© vendu."],
    kijiji: ["Supprimer l'annonce (ne pas seulement l'archiver)."],
    lespac: ["Retirer l'annonce depuis votre compte."],
    ebay: ["Terminer l'annonce depuis Seller Hub."],
  },
  cloture: ["Cocher chaque plateforme dans l'application: l'article n'est fermÃ© que lorsque toutes sont retirÃ©es."],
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
