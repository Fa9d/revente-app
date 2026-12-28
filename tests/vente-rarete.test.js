import test from "node:test";
import assert from "node:assert/strict";
import { makeEvent } from "../core/domain/events.js";
import { executerVente } from "../apps/cli/vente.js";

let seq = 0;
const ev = (type, payload) => makeEvent(type, payload, { id: "r" + ++seq });
function journalAvec(ventes) {
  const events = [];
  for (const [id, marque, type, prix] of ventes) {
    events.push(ev("article_cree", { articleId: id, niche: "vetements", description: id }));
    if (marque) events.push(ev("fiche_enregistree", { articleId: id, fiche: { marque, type } }));
    events.push(ev("vente_confirmee", { articleId: id, plateforme: "facebook", prixCents: prix }));
  }
  return { append: (e) => events.push(e), tous: () => events };
}
async function lancer(argv, journal) {
  const lignes = [];
  await executerVente(argv, { journal, out: (s) => lignes.push(s) });
  return lignes.join("\n");
}

test("vente rarete: tous les modèles, avec les articles sans fiche", async () => {
  const j = journalAvec([["a1", "Gap", "cardigan", 2000], ["a2", "Gap", "cardigan", 2100], ["a3", "Gap", "cardigan", 2200], ["a4", null, null, 3000]]);
  const s = await lancer(["rarete"], j);
  assert.match(s, /gap\|cardigan\s+courant/);
  assert.match(s, /1 article\(s\) vendu\(s\) sans fiche/);
});
test("vente rarete --marque --type: modèle jamais vendu = inconnu", async () => {
  const j = journalAvec([["a1", "Gap", "cardigan", 2000]]);
  assert.match(await lancer(["rarete", "--marque", "Levi's", "--type", "jean"], j), /inconnu/);
});
test("vente rarete: --marque seul est refusé", async () => {
  await assert.rejects(lancer(["rarete", "--marque", "Gap"], journalAvec([])), /vont ensemble/);
});