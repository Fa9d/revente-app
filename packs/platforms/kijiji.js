// Kijiji: pas d'API publique, automatisation interdite sans permission Ã©crite, une seule annonce active par article.
// L'adaptateur produit donc une fiche de saisie (champ par champ, prÃªte Ã  copier).
export const kijijiFiche = {
  id: "kijiji_fiche",
  automatisable: false,
  exporter(articles) {
    return articles.map((a) => ({
      articleId: a.id,
      champs: [
        { libelle: "Titre", valeur: a.titre },
        { libelle: "CatÃ©gorie", valeur: a.categorie ?? "" },
        { libelle: "Prix ($)", valeur: (a.prixCents / 100).toFixed(2) },
        { libelle: "Ville", valeur: a.ville ?? "MontrÃ©al" },
        { libelle: "Description", valeur: `${a.description}\n\nRÃ©f. ${a.id}` },
      ],
      rappel: "Une seule annonce active par article. Enregistrez le lien de l'annonce crÃ©Ã©e dans l'application.",
    }));
  },
};
