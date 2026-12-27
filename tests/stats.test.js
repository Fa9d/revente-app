import test from "node:test";
import assert from "node:assert/strict";
import { summarize, filtrerAberrants, median } from "../core/domain/stats.js";

test("rÃ©sumÃ© vide", () => { const s = summarize([]); assert.equal(s.n, 0); assert.equal(s.anecdotique, true); });
test("moins de trois ventes = anecdotique", () => assert.equal(summarize([5000, 9000]).anecdotique, true));
test("la mÃ©diane rÃ©siste Ã  une vente record", () => {
  const s = summarize([2000, 2200, 2100, 2300, 50000]);
  assert.equal(s.p50, 2200);
  assert.equal(s.plafondObserve, 50000);
});
test("les valeurs aberrantes sont Ã©cartÃ©es du calcul robuste", () => {
  const f = filtrerAberrants([2000, 2100, 2200, 2150, 2050, 50000]);
  assert.ok(!f.includes(50000));
  assert.equal(median([1, 2, 3]), 2);
});
test("la confiance augmente avec le nombre de ventes", () => {
  const a = summarize([2000, 2100, 2200]).confiance;
  const b = summarize(Array.from({ length: 30 }, (_, i) => 2000 + (i % 3) * 100)).confiance;
  assert.ok(b > a);
});
