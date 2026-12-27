#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ouvrirJournalSqlite } from "../../adapters/sqlite/journal.js";
import { executer } from "./revente.js";

const chemin = process.env.REVENTE_DB ?? "data/revente.db";
mkdirSync(dirname(chemin), { recursive: true });
const journal = await ouvrirJournalSqlite(chemin);
try {
  executer(process.argv.slice(2), { journal, out: console.log });
} catch (e) {
  console.error(`Erreur: ${e.message}`);
  process.exitCode = 1;
} finally {
  journal.close();
}