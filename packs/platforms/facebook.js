import { csvLine } from "./csv.js";

// ATTENTION: les en-tÃªtes ci-dessous sont un point de dÃ©part. Alignez-les sur le modÃ¨le officiel
// tÃ©lÃ©chargÃ© depuis Facebook (Marketplace > importation de plusieurs articles) avant le premier import.
// Facebook exige au minimum un titre, un prix et une description; le prix est un nombre entier sans symbole.
export const COLONNES = [
  { entete: "TITLE", champ: (a) => a.titre },
  { entete: "PRICE", champ: (a) => Math.round(a.prixCents / 100) },
  { entete: "DESCRIPTION", champ: (a) => `${a.description}\n\nRÃ©f. ${a.id}` },
  { entete: "CATEGORY", champ: (a) => a.categorie ?? "" },
  { entete: "CONDITION", champ: (a) => a.etat ?? "" },
];

export const facebookCsv = {
  id: "facebook_csv",
  automatisable: false, // l'import CSV est lancÃ© manuellement depuis un ordinateur
  exporter(articles, colonnes = COLONNES) {
    const lignes = [csvLine(colonnes.map((c) => c.entete))];
    for (const a of articles) {
      if (!a.titre || !Number.isInteger(a.prixCents)) throw new Error(`Article ${a.id}: titre et prixCents (entier) requis`);
      lignes.push(csvLine(colonnes.map((c) => c.champ(a))));
    }
    return lignes.join("\n") + "\n";
  },
};
