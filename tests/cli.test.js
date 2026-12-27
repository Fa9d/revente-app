import test from "node:test";
import assert from "node:assert/strict";
import { creerJournalMemoire } from "../core/ports/journal.js";
import { executer } from "../apps/cli/revente.js";

function session() {
  const journal = creerJournalMemoire();
  const lignes = [];
  const run = (...args) => { lignes.length = 0; executer(args, { journal, out: (l) => lignes.push(l) }); return lignes.join("\n"); };
  return { run, journal };
}
const base = (s) => {
  s.run("article", "--niche", "textile", "--description", "Cardigan");
  s.run("achat", "--article", "A-0001", "--prix", "6,00", "--tournee", "T1");
};

test("parcours complet: achat, publication, vente, retraits, fermeture", () => {
  const s = session(); base(s);
  s.run("publier", "--article", "A-0001", "--plateforme", "facebook", "--lien", "https://fb/1");
  s.run("publier", "--article", "A-0001", "--plateforme", "kijiji");
  const v = s.run("vendre", "--article", "A-0001", "--plateforme", "facebook", "--prix", "55");
  assert.match(v, /vendu_a_retirer/);
  assert.match(v, /\[kijiji\]/);
  assert.match(s.run("retraits"), /A-0001: Ã  retirer sur facebook, kijiji/);
  assert.match(s.run("retirer", "--article", "A-0001", "--plateforme", "facebook"), /Encore actives: kijiji/);
  assert.match(s.run("retirer", "--article", "A-0001", "--plateforme", "kijiji"), /Statut de A-0001: ferme/);
  assert.equal(s.run("retraits"), "Aucun retrait en attente.");
});
test("refus: doublon d'annonce, retrait inexistant, vente sans achat, double achat", () => {
  const s = session();
  s.run("article", "--niche", "textile", "--description", "Veste");
  assert.throws(() => s.run("vendre", "--article", "A-0001", "--plateforme", "kijiji", "--prix", "20"), /d'abord l'achat/);
  s.run("achat", "--article", "A-0001", "--prix", "5");
  assert.throws(() => s.run("achat", "--article", "A-0001", "--prix", "5"), /dÃ©jÃ  enregistrÃ©/);
  s.run("publier", "--article", "A-0001", "--plateforme", "kijiji");
  assert.throws(() => s.run("publier", "--article", "A-0001", "--plateforme", "KIJIJI"), /dÃ©jÃ  une annonce active/);
  assert.throws(() => s.run("retirer", "--article", "A-0001", "--plateforme", "facebook"), /pas d'annonce active/);
});
test("validation des saisies", () => {
  const s = session(); base(s);
  assert.throws(() => s.run("achat", "--article", "A-0002", "--prix", "5"), /Article inconnu/);
  s.run("article", "--niche", "x", "--description", "y");
  assert.throws(() => s.run("achat", "--article", "A-0002", "--prix", "abc"), /montant invalide/);
  assert.throws(() => s.run("effort", "--article", "A-0001", "--phase", "tri", "--minutes", "2.5"), /entier/);
  assert.throws(() => s.run("publier", "--article"), /Valeur manquante/);
  assert.throws(() => s.run("inconnu"), /Commande inconnue/);
});
test("marge: part de tournÃ©e rÃ©partie sans perdre un cent, taux horaire et indice d'effort", () => {
  const s = session(); base(s);
  s.run("article", "--niche", "textile", "--description", "Pull");
  s.run("achat", "--article", "A-0002", "--prix", "4,00", "--tournee", "T1");
  s.run("article", "--niche", "textile", "--description", "Jupe");
  s.run("achat", "--article", "A-0003", "--prix", "3,00", "--tournee", "T1");
  s.run("depense", "--tournee", "T1", "--libelle", "Essence", "--montant", "10,00");
  s.run("effort", "--article", "A-0001", "--phase", "recherche", "--minutes", "20");
  s.run("effort", "--article", "A-0001", "--phase", "photos", "--minutes", "10");
  s.run("vendre", "--article", "A-0001", "--plateforme", "facebook", "--prix", "30");
  const m = s.run("marge", "--article", "A-0001");
  assert.match(m, /part de tournÃ©e 3,34 \$/);
  assert.match(m, /CoÃ»t complet: 9,34 \$/);
  assert.match(m, /Marge: 20,66 \$/);
  assert.match(m, /Taux horaire: 41,32 \$ \/ h/);
  const parts = [2, 3].map((n) => { s.run("vendre", "--article", `A-000${n}`, "--plateforme", "kijiji", "--prix", "20"); return s.run("marge", "--article", `A-000${n}`).match(/part de tournÃ©e (\d+,\d+)/)[1]; });
  assert.deepEqual(parts, ["3,33", "3,33"]);
});
test("prix plancher en ligne de commande", () => {
  const s = session();
  assert.equal(s.run("plancher", "--cout", "10", "--marge-min", "0.30", "--frais-pct", "0.10"), "Prix plancher: 14,45 $");
});