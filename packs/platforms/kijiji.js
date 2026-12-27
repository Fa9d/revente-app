// Kijiji: pas d'API publique, automatisation interdite sans permission écrite, une seule annonce active par article.
// L'adaptateur produit donc une fiche de saisie (champ par champ, prête à copier).
export const kijijiFiche = {
  id: "kijiji_fiche",
  automatisable: false,
  exporter(articles) {
    return articles.map((a) => ({
      articleId: a.id,
      champs: [
        { libelle: "Titre", valeur: a.titre },
        { libelle: "Catégorie", valeur: a.categorie ?? "" },
        { libelle: "Prix ($)", valeur: (a.prixCents / 100).toFixed(2) },
        { libelle: "Ville", valeur: a.ville ?? "Montréal" },
        { libelle: "Description", valeur: `${a.description}\n\nRéf. ${a.id}` },
      ],
      rappel: "Une seule annonce active par article. Enregistrez le lien de l'annonce créée dans l'application.",
    }));
  },
};
