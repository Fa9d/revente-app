#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { ouvrirJournalSqlite } from "../../adapters/sqlite/journal.js";
import { articlesVendus } from "../../packs/photos/ventes-journal.js";
import { planNettoyage, appliquerNettoyage } from "../../packs/photos/nettoyage.js";

const args = process.argv.slice(2);
const appliquer = args.includes("--appliquer");
const iJours = args.indexOf("--jours");
const jours = iJours >= 0 ? Number(args[iJours + 1]) : 60;
if (!Number.isFinite(jours) || jours < 0) {
  console.error("Erreur: --jours doit être un nombre positif");
  process.exit(1);
}

const chemin = process.env.REVENTE_DB ?? "data/revente.db";
const racine = resolve(process.env.REVENTE_PHOTOS ?? "fiches/photos");

mkdirSync(dirname(chemin), { recursive: true });
const journal = await ouvrirJournalSqlite(chemin);
try {
  const vendus = articlesVendus(journal.tous());
  const plan = await planNettoyage(vendus, { racine, jours });
  console.log(`Journal: ${chemin} | Photos: ${racine} | Rétention: ${jours} jours`);
  console.log(`Articles vendus: ${vendus.length}`);
  console.log(`\nÀ supprimer (${plan.aSupprimer.length} fichier(s)):`);
  for (const f of plan.aSupprimer) console.log(`  ${f}`);
  console.log(`\nConservés (${plan.conserves.length}):`);
  for (const c of plan.conserves) console.log(`  ${c.id}: ${c.raison}`);
  if (appliquer) {
    const n = await appliquerNettoyage(plan);
    console.log(`\n${n} fichier(s) supprimé(s).`);
  } else {
    console.log("\nAperçu seulement. Rien n'a été supprimé. Ajoutez --appliquer pour supprimer.");
  }
} catch (e) {
  console.error(`Erreur: ${e.message}`);
  process.exitCode = 1;
} finally {
  journal.close();
}
