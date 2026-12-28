import { test } from "node:test";
import assert from "node:assert/strict";
import { makeEvent } from "../core/domain/events.js";
import { articlesVendus } from "../packs/photos/ventes-journal.js";

const vente = (articleId, at) => makeEvent("vente_confirmee", { articleId, plateforme: "kijiji", prixCents: 2800 }, { at });

test("une vente confirmée donne l'article et sa date", () => {
  assert.deepEqual(articlesVendus([vente("A-0001", "2026-10-01T10:00:00.000Z")]), [{ id: "A-0001", venduLe: "2026-10-01T10:00:00.000Z" }]);
});

test("la vente la plus récente l'emporte, quel que soit l'ordre du journal", () => {
  const r = articlesVendus([vente("A-0001", "2026-11-01T10:00:00.000Z"), vente("A-0001", "2026-10-01T10:00:00.000Z")]);
  assert.deepEqual(r, [{ id: "A-0001", venduLe: "2026-11-01T10:00:00.000Z" }]);
});

test("les autres événements sont ignorés", () => {
  const achat = makeEvent("achat_enregistre", { articleId: "A-0002", prixCents: 800, taxesCents: 0 });
  assert.deepEqual(articlesVendus([achat]), []);
});
