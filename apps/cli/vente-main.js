#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ouvrirJournalSqlite } from "../../adapters/sqlite/journal.js";
import { executerVente } from "./vente.js";

const chemin = process.env.REVENTE_DB ?? "data/revente.db";
let journal = null;
try {
  mkdirSync(dirname(chemin), { recursive: true });
  journal = await ouvrirJournalSqlite(chemin);
} catch (e) {
  console.error(`Avertissement: journal indisponible (${e.message})`);
}
try {
  await executerVente(process.argv.slice(2), { journal });
} catch (e) {
  console.error(`Erreur: ${e.message}`);
  process.exitCode = 1;
} finally {
  journal?.close();
}
