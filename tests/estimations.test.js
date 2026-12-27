import test from "node:test";
import assert from "node:assert/strict";
import { scorerModeles, consensus, ecartPct } from "../core/domain/estimations.js";

const proche = (a, b) => Math.abs(a - b) < 1e-9;

test("écart signé: positif quand le modèle surévalue", () => {
  assert.ok(proche(ecartPct(3000, 2000), 0.5));
  assert.ok(proche(ecartPct(1800, 2000), -0.1));
});

test("les modèles sont classés par erreur médiane contre les prix réels", () => {
  const est = [
    { articleId: "A", modele: "gemini", prixCents: 2200, basCents: 1800, hautCents: 2500, latenceMs: 900 },
    { articleId: "B", modele: "gemini", prixCents: 3600, basCents: 3500, hautCents: 4200, latenceMs: 1100 },
    { articleId: "A", modele: "qwen", prixCents: 3000, basCents: 2500, hautCents: 3500, latenceMs: 20000 },
    { articleId: "B", modele: "qwen", prixCents: 5000, basCents: 4500, hautCents: 5500, latenceMs: 25000 },
    { articleId: "C", modele: "qwen", prixCents: 1000 },
  ];
  const r = scorerModeles(est, { A: 2000, B: 4000 });
  assert.deepEqual(r.map((x) => x.modele), ["gemini", "qwen"]);
  assert.equal(r[1].n, 2);
  assert.ok(proche(r[0].erreurAbsMediane, 0.1));
  assert.ok(proche(r[0].biais, 0));
  assert.ok(proche(r[1].biais, 0.375));
  assert.equal(r[0].dansFourchette, 1);
  assert.equal(r[1].dansFourchette, 0);
});

test("consensus: divergence importante => à vérifier", () => {
  const r = consensus([{ prixCents: 2000 }, { prixCents: 3000 }, { prixCents: 2200 }]);
  assert.equal(r.medianeCents, 2200);
  assert.equal(r.aVerifier, true);
  assert.match(r.raison, /divergent/);
});

test("consensus: estimations proches => pas de drapeau", () => {
  const r = consensus([{ prixCents: 2000 }, { prixCents: 2100 }, { prixCents: 2200 }]);
  assert.equal(r.medianeCents, 2100);
  assert.equal(r.aVerifier, false);
});

test("consensus: un seul modèle ou aucun => à vérifier", () => {
  assert.equal(consensus([{ prixCents: 2000 }]).aVerifier, true);
  assert.equal(consensus([]).medianeCents, null);
});