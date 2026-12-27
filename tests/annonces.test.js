import test from "node:test";
import assert from "node:assert/strict";
import { validerFiche } from "../core/domain/fiche.js";
import { LIMITES, construireTitre, construireDescription } from "../packs/platforms/annonces.js";

const { fiche } = validerFiche({ type: "cardigan", genre: "femme", marque: "Gap", couleur: "gris", matiere: "coton", taille: "M",
  etat: "tres_bon", etiquettes_visibles: ["Gap", "M", "100% coton"], confiance: 0.9 });

test("le titre est dans la langue demandée", () => {
  assert.match(construireTitre(fiche, 65, "fr"), /taille M/);
  assert.match(construireTitre(fiche, 65, "en"), /size M/);
  assert.match(construireTitre(fiche, 65, "en"), /women's/);
});

test("le titre ne dépasse jamais la limite de la plateforme", () => {
  const longue = { ...fiche, marque: "Marque très très longue", type: "veste en cuir doublée" };
  for (const [nom, l] of Object.entries(LIMITES)) {
    if (l.titre) for (const langue of ["fr", "en"]) assert.ok(construireTitre(longue, l.titre, langue).length <= l.titre, `${nom} ${langue}`);
  }
});

test("la description française d'une plateforme locale propose la remise en main propre", () => {
  const d = construireDescription(fiche, "facebook", { langue: "fr", ville: "Montréal" });
  assert.match(d, /Marque: Gap/);
  assert.match(d, /Remise en main propre à Montréal\./);
  assert.doesNotMatch(d, /Expédition avec suivi/);
});

test("la description anglaise d'une plateforme locale propose le pickup", () => {
  const d = construireDescription(fiche, "kijiji", { langue: "en", ville: "Montreal" });
  assert.match(d, /Brand: Gap/);
  assert.match(d, /Local pickup in Montreal\./);
  assert.doesNotMatch(d, /Tracked shipping/);
});

test("les plateformes expédiées parlent d'expédition avec suivi dans les deux langues", () => {
  for (const p of ["ebay", "poshmark", "depop"]) {
    assert.match(construireDescription(fiche, p, { langue: "fr" }), /Expédition avec suivi\./, p);
    assert.match(construireDescription(fiche, p, { langue: "en" }), /Tracked shipping\./, p);
    assert.doesNotMatch(construireDescription(fiche, p, { langue: "en" }), /Local pickup/, p);
  }
});

test("les défauts sont mentionnés, sinon la mention 'aucun défaut' apparaît", () => {
  const avec = { ...fiche, defauts: ["petite tache"] };
  assert.match(construireDescription(avec, "ebay", { langue: "fr" }), /petite tache/);
  assert.match(construireDescription(fiche, "ebay", { langue: "fr" }), /Aucun défaut/);
  assert.match(construireDescription(fiche, "ebay", { langue: "en" }), /No flaws/);
});

test("les limites non confirmées sont déclarées comme telles", () => {
  assert.equal(LIMITES.kijiji.verifie, false);
  assert.equal(LIMITES.lespac.verifie, false);
  assert.equal(LIMITES.depop.titre, null);
  for (const l of Object.values(LIMITES)) assert.ok(l.description > 0);
});