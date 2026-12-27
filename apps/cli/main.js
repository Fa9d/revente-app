#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ouvrirJournalSqlite } from "../../adapters/sqlite/journal.js";
import { sauvegarderBase, restaurerBase } from "../../adapters/sqlite/sauvegarde.js";
import { executer, lireArgs } from "./revente.js";

const chemin = process.env.REVENTE_DB ?? "data/revente.db";
const argv = process.argv.slice(2);
try {
  const { cmd, opts } = lireArgs(argv);
  if (cmd === "sauvegarde") {
    const r = await sauvegarderBase(chemin, opts.vers ?? "sauvegardes");
    console.log(`Sauvegarde créée: ${r.chemin}`);
    console.log(`Vérifiée: ${r.evenements} événement(s), intégrité ok.`);
  } else if (cmd === "restaurer") {
    if (!opts.depuis) throw new Error("Option manquante: --depuis FICHIER");
    const r = await restaurerBase(opts.depuis, chemin);
    console.log(`Base restaurée: ${r.evenements} événement(s).`);
    for (const f of r.miseDeCote) console.log(`Ancien fichier conservé: ${f}`);
  } else {
    mkdirSync(dirname(chemin), { recursive: true });
    const journal = await ouvrirJournalSqlite(chemin);
    try {
      executer(argv, { journal, out: console.log });
    } finally {
      journal.close();
    }
  }
} catch (e) {
  console.error(`Erreur: ${e.message}`);
  process.exitCode = 1;
}