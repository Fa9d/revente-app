#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ouvrirJournalSqlite } from "../../adapters/sqlite/journal.js";
import { creerServeur } from "./serveur.js";

const chemin = process.env.REVENTE_DB ?? "data/revente.db";
const port = Number(process.env.PORT ?? 3000);
mkdirSync(dirname(chemin), { recursive: true });
const serveur = creerServeur({ ouvrirJournal: () => ouvrirJournalSqlite(chemin) });
serveur.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Le port ${port} est déjà utilisé: PORT=3001 npm run web` : e.message); process.exit(1); });
serveur.listen(port, "127.0.0.1", () => console.log(`Interface locale: http://localhost:${port}  (Ctrl+C pour arrêter)`));
