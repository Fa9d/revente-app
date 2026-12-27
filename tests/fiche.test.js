import test from "node:test";
import assert from "node:assert/strict";
import { validerFiche } from "../core/domain/fiche.js";

const base = { type: "cardigan", genre: "femme", marque: "Gap", couleur: "gris", matiere: "coton", taille: "M",
  etat: "tres_bon", etiquettes_visibles: ["Gap", "M", "100% coton"], confiance: 0.9 };

test("une fiche sans type est refusée", () => {
  const r = validerFiche({ ...base, type: "" });
  assert.equal(r.fiche, null);
  assert.equal(r.erreurs.length, 1);
});

test("une marque lue sur l'étiquette est vérifiée", () => {
  const { fiche, avertissements } = validerFiche(base);
  assert.equal(fiche.marqueVerifiee, true);
  assert.equal(fiche.matiereVerifiee, true);
  assert.equal(avertissements.length, 0);
});

test("une marque absente des étiquettes est signalée", () => {
  const { fiche, avertissements } = validerFiche({ ...base, etiquettes_visibles: ["M"] });
  assert.equal(fiche.marqueVerifiee, false);
  assert.ok(avertissements.some((a) => a.includes("Marque")));
});

test("une matière sans pourcentage lisible n'est pas confirmée", () => {
  const { fiche, avertissements } = validerFiche({ ...base, etiquettes_visibles: ["Gap", "M"] });
  assert.equal(fiche.matiereVerifiee, false);
  assert.ok(avertissements.some((a) => a.includes("Matière")));
});

test("les synonymes d'état anglais sont reconnus", () => {
  assert.equal(validerFiche({ ...base, etat: "like new" }).fiche.etat, "comme_neuf");
  assert.equal(validerFiche({ ...base, etat: "good" }).fiche.etat, "bon");
});

test("une confiance faible et une taille manquante donnent des avertissements", () => {
  const { avertissements } = validerFiche({ ...base, confiance: 0.3, taille: "" });
  assert.ok(avertissements.some((a) => a.includes("peu fiable")));
  assert.ok(avertissements.some((a) => a.includes("Taille")));
});