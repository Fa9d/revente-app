import test from "node:test";
import assert from "node:assert/strict";
import { makeEvent, projectArticles, orphelins, validateEvent } from "../core/domain/events.js";
import { genererListeRetrait } from "../packs/procedures/retrait.js";
import { uuidv7 } from "../core/domain/ids.js";

const ev = (t, p, at) => makeEvent(t, p, { at });
const base = [
  ev("article_cree", { articleId: "A1", niche: "textile", description: "Cardigan" }, "2027-01-10T10:00:00Z"),
  ev("achat_enregistre", { articleId: "A1", prixCents: 600, taxesCents: 0 }, "2027-01-10T10:05:00Z"),
  ev("annonce_publiee", { articleId: "A1", plateforme: "facebook", lien: "https://fb/1" }, "2027-01-11T09:00:00Z"),
  ev("annonce_publiee", { articleId: "A1", plateforme: "kijiji", lien: "https://kj/1" }, "2027-01-11T09:10:00Z"),
];
test("validation des Ã©vÃ©nements", () => {
  assert.throws(() => validateEvent("vente_confirmee", { articleId: "A1" }), /manquants/);
  assert.throws(() => validateEvent("achat_enregistre", { articleId: "A1", prixCents: 6.5, taxesCents: 0 }), /entier/);
  assert.throws(() => validateEvent("inconnu", {}), /inconnu/);
});
test("les Ã©vÃ©nements sont immuables", () => {
  const e = base[0];
  assert.throws(() => { "use strict"; e.type = "autre"; }, TypeError);
});
test("statut publiÃ© puis vendu Ã  retirer puis fermÃ©", () => {
  assert.equal(projectArticles(base).articles.get("A1").statut, "publie");
  const vendu = [...base, ev("vente_confirmee", { articleId: "A1", plateforme: "facebook", prixCents: 5500 }, "2027-01-12T12:00:00Z")];
  const s1 = projectArticles(vendu);
  assert.equal(s1.articles.get("A1").statut, "vendu_a_retirer");
  assert.deepEqual(orphelins(s1)[0].plateformes.sort(), ["facebook", "kijiji"]);
  const r1 = [...vendu, ev("annonce_retiree", { articleId: "A1", plateforme: "facebook" }, "2027-01-12T12:10:00Z")];
  assert.equal(projectArticles(r1).articles.get("A1").statut, "vendu_a_retirer");
  const r2 = [...r1, ev("annonce_retiree", { articleId: "A1", plateforme: "kijiji" }, "2027-01-12T12:20:00Z")];
  assert.equal(projectArticles(r2).articles.get("A1").statut, "ferme");
  assert.equal(orphelins(projectArticles(r2)).length, 0);
});
test("doublon dÃ©tectÃ© sur une mÃªme plateforme", () => {
  const e = [...base, ev("annonce_publiee", { articleId: "A1", plateforme: "kijiji", lien: "https://kj/2" }, "2027-01-13T09:00:00Z")];
  assert.equal(projectArticles(e).anomalies[0].type, "doublon");
});
test("effort cumulÃ© par phase", () => {
  const e = [...base, ev("effort_enregistre", { articleId: "A1", phase: "nettoyage", minutes: 20 }, "2027-01-10T18:00:00Z"), ev("effort_enregistre", { articleId: "A1", phase: "photos", minutes: 15 }, "2027-01-10T18:30:00Z")];
  const a = projectArticles(e).articles.get("A1");
  assert.equal(a.effortTotal, 35);
});
test("liste de retrait gÃ©nÃ©rÃ©e depuis la procÃ©dure (donnÃ©es)", () => {
  const e = [...base, ev("vente_confirmee", { articleId: "A1", plateforme: "facebook", prixCents: 5500 }, "2027-01-12T12:00:00Z")];
  const a = projectArticles(e).articles.get("A1");
  const liste = genererListeRetrait(a);
  assert.ok(liste.some((t) => t.plateforme === "facebook" && /vendu/i.test(t.etape)));
  assert.ok(liste.some((t) => t.plateforme === "kijiji" && /Supprimer/.test(t.etape)));
});
test("identifiants UUID v7 uniques et ordonnÃ©s", () => {
  const a = uuidv7(1_700_000_000_000), b = uuidv7(1_700_000_000_001);
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.ok(a < b);
});
