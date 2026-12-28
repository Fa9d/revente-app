import test from "node:test";
import assert from "node:assert/strict";
import { makeEvent, projectArticles } from "../core/domain/events.js";
import { cleModele, ventesParModele, classerModele, classerTous } from "../core/domain/rarete-journal.js";

const now = "2026-12-28";
let seq = 0;
const ev = (type, payload, at = "2026-01-01T00:00:00.000Z") => makeEvent(type, payload, { id: "e" + ++seq, at });

function vendu(id, marque, type, prixCents, at, plateforme = "facebook") {
  const evs = [ev("article_cree", { articleId: id, niche: "vetements", description: id })];
  if (marque) evs.push(ev("fiche_enregistree", { articleId: id, fiche: { marque, type } }));
  evs.push(ev("vente_confirmee", { articleId: id, plateforme, prixCents }, at));
  return evs;
}
const etat = (...groupes) => projectArticles(groupes.flat());

test("clé de modèle: casse et accents ignorés", () => {
  assert.equal(cleModele("GAP", "Cárdigan"), "gap|cardigan");
  assert.equal(cleModele("Gap", null), null);
});
test("trois ventes récentes d'un modèle = courant", () => {
  const s = etat(
    vendu("a1", "Gap", "cardigan", 2000, "2026-08-01T12:00:00.000Z"),
    vendu("a2", "gap", "Cardigan", 2100, "2026-10-01T12:00:00.000Z", "poshmark"),
    vendu("a3", "GAP", "cardigan", 2200, "2026-11-01T12:00:00.000Z"),
  );
  const r = classerModele(s, "Gap", "cardigan", { now });
  assert.equal(r.classe, "courant");
  assert.equal(r.n, 3);
  assert.deepEqual(r.plateformes.sort(), ["facebook", "poshmark"]);
});
test("modèle jamais vendu = inconnu", () => {
  const s = etat(vendu("a1", "Gap", "cardigan", 2000, "2026-10-01T12:00:00.000Z"));
  assert.equal(classerModele(s, "Levi's", "jean", { now }).classe, "inconnu");
});
test("article vendu sans fiche: listé à part, non classé", () => {
  const s = etat(vendu("a1", null, null, 2000, "2026-10-01T12:00:00.000Z"));
  assert.deepEqual(ventesParModele(s).sansFiche, ["a1"]);
  assert.equal(ventesParModele(s).groupes.size, 0);
});
test("un article non vendu n'entre pas dans les ventes", () => {
  const s = etat([
    ev("article_cree", { articleId: "b1", niche: "vetements", description: "x" }),
    ev("fiche_enregistree", { articleId: "b1", fiche: { marque: "Gap", type: "cardigan" } }),
  ]);
  assert.equal(classerModele(s, "Gap", "cardigan", { now }).n, 0);
});
test("classerTous: un modèle courant et un modèle à vente unique", () => {
  const s = etat(
    vendu("a1", "Gap", "cardigan", 2000, "2026-08-01T12:00:00.000Z"),
    vendu("a2", "Gap", "cardigan", 2100, "2026-10-01T12:00:00.000Z"),
    vendu("a3", "Gap", "cardigan", 2200, "2026-11-01T12:00:00.000Z"),
    vendu("a4", "Levi's", "jean", 6000, "2026-11-15T12:00:00.000Z"),
  );
  const { modeles } = classerTous(s, { now });
  const par = Object.fromEntries(modeles.map((m) => [m.cle, m.classe]));
  assert.equal(par["gap|cardigan"], "courant");
  assert.equal(par["levi's|jean"], "exception");
});