import test from "node:test";
import assert from "node:assert/strict";
import { classer } from "../core/domain/rarete.js";

const now = "2026-12-28";
const v = (prixCents, date) => ({ prixCents, date });

test("aucune vente = inconnu", () => {
  const r = classer([], { now });
  assert.equal(r.classe, "inconnu");
  assert.equal(r.n, 0);
});
test("signal positif sans vente = exceptionnel", () => {
  assert.equal(classer([], { now, signaux: ["collaboration"] }).classe, "exceptionnel");
});
test("vente unique = exception", () => {
  assert.equal(classer([v(5000, "2026-10-01")], { now }).classe, "exception");
});
test("vente record: exception, extrême conservé dans le résumé complet", () => {
  const r = classer([v(2000, "2026-06-01"), v(2200, "2026-07-01"), v(2100, "2026-08-01"), v(2300, "2026-09-01"), v(50000, "2026-10-01")], { now });
  assert.equal(r.classe, "exception");
  assert.deepEqual(r.extremes, [50000]);
  assert.equal(r.resume.max, 50000);
  assert.ok(r.resumeRobuste.max < 50000);
});
test("trois ventes récentes = courant", () => {
  const r = classer([v(2000, "2026-06-01"), v(2100, "2026-09-01"), v(2200, "2026-11-01")], { now });
  assert.equal(r.classe, "courant");
  assert.equal(r.derniereVente, "2026-11-01");
});
test("ventes anciennes = rare", () => {
  const r = classer([v(2000, "2025-01-01"), v(2100, "2025-03-01"), v(2200, "2025-06-01")], { now });
  assert.equal(r.classe, "rare");
  assert.ok(r.moisDepuisDerniere > 12);
});
test("deux ventes = rare", () => {
  assert.equal(classer([v(2000, "2026-09-01"), v(2100, "2026-10-01")], { now }).classe, "rare");
});