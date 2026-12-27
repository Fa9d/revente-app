import test from "node:test";
import assert from "node:assert/strict";
import { resolve, valeur } from "../core/domain/params.js";
import { PARAMETRES } from "../packs/geo/params.js";

const ctx = { pays: "ca", province: "qc", ville: "mtl" };
test("la TVQ se rÃ©sout au niveau province", () => assert.equal(valeur(PARAMETRES, "tvq", ctx, "2027-03-01"), 0.09975));
test("la TPS se rÃ©sout au niveau pays", () => assert.equal(valeur(PARAMETRES, "tps", ctx, "2027-03-01"), 0.05));
test("le niveau le plus prÃ©cis l'emporte", () => {
  const l = [...PARAMETRES, { cle: "marge_min_pct", valeur: 0.4, portee: "niche", idPortee: "vinyles", version: 1, validDu: "2027-01-01", validAu: null }];
  assert.equal(valeur(l, "marge_min_pct", { ...ctx, niche: "vinyles" }, "2027-02-01"), 0.4);
  assert.equal(valeur(l, "marge_min_pct", ctx, "2027-02-01"), 0.3);
});
test("une nouvelle version avec date d'effet remplace l'ancienne, sans effacer l'historique", () => {
  const l = [
    { cle: "tvq", valeur: 0.09975, portee: "province", idPortee: "qc", version: 1, validDu: "2013-01-01", validAu: "2027-06-01" },
    { cle: "tvq", valeur: 0, portee: "province", idPortee: "qc", version: 2, validDu: "2027-06-01", validAu: null },
  ];
  assert.equal(valeur(l, "tvq", ctx, "2027-05-31"), 0.09975);
  assert.equal(valeur(l, "tvq", ctx, "2027-06-01"), 0);
});
test("paramÃ¨tre absent: erreur claire", () => assert.throws(() => valeur(PARAMETRES, "inexistant", ctx, "2027-01-01"), /introuvable/));
test("resolve retourne la source", () => assert.ok(resolve(PARAMETRES, "tvq", ctx, "2027-03-01").source.includes("abolition")));
