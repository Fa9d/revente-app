import test from "node:test";
import assert from "node:assert/strict";
import { allocateByWeight, coutComplet, prixPlancher, netRecu, margeReelle, tauxHoraire, prixAchatMax, coutTrajet, seuilTournee, decisionAchat } from "../core/domain/calc.js";

test("la rÃ©partition ne perd aucun cent", () => {
  const r = allocateByWeight(1700, [{ id: "a", weight: 6000 }, { id: "b", weight: 3500 }]);
  assert.equal(r.a + r.b, 1700);
  assert.deepEqual(r, { a: 1074, b: 626 });
});
test("rÃ©partition sans poids: parts Ã©gales, somme exacte", () => {
  const r = allocateByWeight(100, [{ id: "a", weight: 0 }, { id: "b", weight: 0 }, { id: "c", weight: 0 }]);
  assert.equal(r.a + r.b + r.c, 100);
});
test("cas du classeur: cardigan A-0001", () => {
  const part = allocateByWeight(1700, [{ id: "A1", weight: 6000 }, { id: "A2", weight: 3500 }]).A1;
  const cout = coutComplet({ achat: 600, remise: 200, partTournee: part });
  assert.equal(cout, 600 + 200 + 1074);
  const net = netRecu({ prix: 5500, fraisPct: 0 });
  assert.equal(margeReelle({ net, cout }), 5500 - 1874);
  assert.equal(tauxHoraire(5500 - 1874, 90), 2417); // 36,26 $ pour 1,5 h
});
test("le prix plancher couvre coÃ»t, marge, frais et livraison", () => {
  const p = prixPlancher({ cout: 1000, margeMinPct: 0.3, fraisPct: 0.1, fraisFixes: 30, livraison: 0 });
  assert.equal(p, Math.ceil((1300 + 30) / 0.9));
  const net = netRecu({ prix: p, fraisPct: 0.1, fraisFixes: 30 });
  assert.ok(net >= 1300);
});
test("pas d'erreur d'arrondi flottant au plancher", () => {
  assert.equal(prixPlancher({ cout: 1000, margeMinPct: 0.3 }), 1300);
});
test("prix d'achat maximal: acheter Ã  ce prix respecte la marge minimale", () => {
  const a = prixAchatMax({ revente: 6000, fraisPct: 0.1, remise: 200, emballage: 100, partTournee: 300, margeMinPct: 0.3 });
  const cout = a + 200 + 100 + 300;
  const net = netRecu({ prix: 6000, fraisPct: 0.1 });
  assert.ok(net >= cout * 1.3 - 1);
  const plus = a + 1 + 200 + 100 + 300;
  assert.ok(net < plus * 1.3 + 1);
});
test("coÃ»t de trajet et seuil de tournÃ©e", () => {
  assert.equal(coutTrajet({ fraisDirects: 1400, dureeHeures: 2.5, valeurTempsParHeure: 2000 }), 1400 + 5000);
  const s = seuilTournee({ fraisTournee: 1700, margesBrutesAttendues: [1500, 900], profitCible: 500 });
  assert.equal(s.atteint, true);
  assert.equal(seuilTournee({ fraisTournee: 1700, margesBrutesAttendues: [800] }).manque, 900);
});
test("dÃ©cision d'achat selon prix, plafond et confiance", () => {
  assert.equal(decisionAchat({ prixDemande: 900, aMax: 800, confiance: 0.9 }).decision, "laisser");
  assert.equal(decisionAchat({ prixDemande: 500, aMax: 800, confiance: 0.9 }).decision, "acheter");
  assert.equal(decisionAchat({ prixDemande: 500, aMax: 800, confiance: 0.2, pariMax: 600 }).decision, "pari_borne");
  assert.equal(decisionAchat({ prixDemande: 700, aMax: 800, confiance: 0.2, pariMax: 600 }).decision, "investiguer");
});
