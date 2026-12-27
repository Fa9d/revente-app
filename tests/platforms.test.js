import test from "node:test";
import assert from "node:assert/strict";
import { facebookCsv } from "../packs/platforms/facebook.js";
import { kijijiFiche } from "../packs/platforms/kijiji.js";
import { assertExporteur } from "../core/ports/index.js";

const art = [{ id: "A-0001", titre: 'Cardigan 100 % cachemire, taille M', prixCents: 5550, description: 'État "très bon".\nSans trous.', categorie: "Vêtements", etat: "Usagé" }];
test("export Facebook: prix entier, guillemets et virgules échappés, référence ajoutée", () => {
  const csv = facebookCsv.exporter(art);
  const [entete, ...reste] = csv.trim().split("\n");
  assert.equal(entete, "TITLE,PRICE,DESCRIPTION,CATEGORY,CONDITION");
  assert.ok(csv.includes('"Cardigan 100 % cachemire, taille M"'));
  assert.ok(csv.includes(",56,")); // 55,50 $ arrondi à l'entier
  assert.ok(csv.includes("Réf. A-0001"));
  assert.ok(csv.includes('""très bon""'));
});
test("export Facebook: refuse un article incomplet", () => assert.throws(() => facebookCsv.exporter([{ id: "x", titre: "", prixCents: 100 }]), /requis/));
test("fiche Kijiji: champs prêts à copier, publication non automatisable", () => {
  const f = kijijiFiche.exporter(art)[0];
  assert.equal(f.champs.find((c) => c.libelle === "Prix ($)").valeur, "55.50");
  assert.equal(kijijiFiche.automatisable, false);
});
test("contrat des exporteurs", () => { assertExporteur(facebookCsv); assertExporteur(kijijiFiche); assert.throws(() => assertExporteur({ id: "x" }), /manquant/); });
