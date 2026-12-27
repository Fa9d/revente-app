import test from "node:test";
import assert from "node:assert/strict";
import { prixAnnonce, margeDefaut } from "../core/domain/prix.js";
import { PLATEFORMES_FRAIS as P } from "../packs/platforms/frais.js";
import { netPlateforme, prixMinimal } from "../core/domain/frais.js";

test("le prix d'annonce sous 100 $ se termine par .99", () => {
  assert.equal(prixAnnonce(2221, 0.15), 2699);
  assert.equal(prixAnnonce(1684, 0.10), 1899);
});

test("dès 100 $, le prix est arrondi au dollar supérieur", () => {
  const p = prixAnnonce(9000, 0.15);
  assert.equal(p % 100, 0);
  assert.ok(p >= 9000 / 0.85);
});

test("le prix d'annonce n'est jamais inférieur au plancher divisé par (1 - marge)", () => {
  for (const plancher of [500, 1684, 2221, 4999, 9999, 20000]) for (const m of [0, 0.1, 0.15, 0.25])
    assert.ok(prixAnnonce(plancher, m) >= plancher / (1 - m) - 1e-6, `${plancher} ${m}`);
});

test("une offre à la marge maximale couvre encore le coût et le rendement visé sur chaque plateforme", () => {
  for (const [id, spec] of Object.entries(P)) {
    const plancher = prixMinimal(spec, { coutCents: 800, roi: 1, aleasPct: 0.05 });
    const marge = margeDefaut(spec);
    const offre = Math.floor(prixAnnonce(plancher, marge) * (1 - marge));
    assert.ok(netPlateforme(spec, { prixCents: offre, aleasPct: 0.05 }).netApresAleas >= 1600, id);
  }
});

test("une marge invalide est refusée", () => {
  assert.throws(() => prixAnnonce(1000, -0.1), RangeError);
  assert.throws(() => prixAnnonce(1000, 0.5), RangeError);
});