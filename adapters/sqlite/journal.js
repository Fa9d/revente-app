// Adaptateur SQLite du journal d'Ã©vÃ©nements (dÃ©pendance: better-sqlite3).
import { readFileSync } from "node:fs";
import { makeEvent } from "../../core/domain/events.js";
import { assertJournal } from "../../core/ports/journal.js";

const SCHEMA = new URL("../../db/schema.sql", import.meta.url);

export async function ouvrirJournalSqlite(chemin) {
  let Database;
  try {
    ({ default: Database } = await import("better-sqlite3"));
  } catch {
    throw new Error("better-sqlite3 n'est pas installÃ©. Lancez: npm install");
  }
  const db = new Database(chemin);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const existe = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'evenement'").get();
  if (!existe) db.exec(readFileSync(SCHEMA, "utf8"));
  // Le journal est en ajout seulement: toute modification ou suppression est refusÃ©e par la base elle-mÃªme.
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS evenement_pas_de_modification BEFORE UPDATE ON evenement
      BEGIN SELECT RAISE(ABORT, 'journal en ajout seulement'); END;
    CREATE TRIGGER IF NOT EXISTS evenement_pas_de_suppression BEFORE DELETE ON evenement
      BEGIN SELECT RAISE(ABORT, 'journal en ajout seulement'); END;
  `);
  const inserer = db.prepare(
    "INSERT INTO evenement (id, at, type, lieu_id, source, confiance, payload) VALUES (?, ?, ?, NULL, ?, ?, ?)");
  const lire = db.prepare("SELECT id, at, type, source, confiance, payload FROM evenement ORDER BY rowid");
  return assertJournal({
    append(e) {
      if (e.lieu != null) throw new Error("Le lieu n'est pas encore pris en charge par l'adaptateur SQLite");
      inserer.run(e.id, e.at, e.type, e.source, e.confiance, JSON.stringify(e.payload));
      return e;
    },
    tous: () => lire.all().map((r) =>
      makeEvent(r.type, JSON.parse(r.payload), { id: r.id, at: r.at, source: r.source, confiance: r.confiance })),
    close: () => db.close(),
  });
}