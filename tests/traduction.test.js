import test from "node:test";
import assert from "node:assert/strict";
import { traduireCouleur, traduireMatiere, traduireMesure, avertissementsTraduction } from "../core/domain/traduction.js";
import { construireDescription } from "../packs/platforms/annonces.js";

test("couleurs courantes et adjectifs placés en anglais", () => {
  assert.equal(traduireCouleur("gris", "en").texte, "gray");
  assert.equal(traduireCouleur("bleu foncé", "en").texte, "dark blue");
  assert.equal(traduireCouleur("gris chiné", "en").texte, "heather gray");
});

test("matières composées et pourcentages", () => {
  assert.equal(traduireMatiere("coton et polyester", "en").texte, "cotton and polyester");
  const r = traduireMatiere("100% coton", "en");
  assert.equal(r.texte, "100% cotton");
  assert.deepEqual(r.inconnus, []);
});

test("un terme inconnu reste tel quel et est signalé", () => {
  const r = traduireCouleur("chartreuse", "en");
  assert.equal(r.texte, "chartreuse");
  assert.deepEqual(r.inconnus, ["chartreuse"]);
});

test("le français n'est jamais modifié", () => {
  assert.equal(traduireCouleur("gris", "fr").texte, "gris");
  assert.equal(traduireMesure("longueur_manches", "fr").texte, "longueur manches");
});

test("libellés de mesures", () => {
  assert.equal(traduireMesure("poitrine", "en").texte, "chest");
  assert.equal(traduireMesure("longueur_manches", "en").texte, "sleeve length");
});

test("avertissements: rien en français, termes inconnus et défauts en anglais", () => {
  const f = { couleur: "chartreuse", matiere: "coton", mesures: { poitrine: "52 cm" }, defauts: ["petite tache"] };
  assert.deepEqual(avertissementsTraduction(f, "fr"), []);
  const av = avertissementsTraduction(f, "en");
  assert.equal(av.length, 2);
  assert.match(av[0], /chartreuse/);
});

test("la description anglaise traduit les valeurs", () => {
  const f = { type: "chandail", marque: "Nike", taille: "M", matiere: "coton", couleur: "gris", mesures: { poitrine: "52 cm" }, defauts: [], mots_cles: [] };
  const d = construireDescription(f, "facebook", { langue: "en" });
  assert.match(d, /cotton/); assert.match(d, /gray/); assert.match(d, /chest 52 cm/);
  assert.doesNotMatch(d, /coton|gris|poitrine/);
});