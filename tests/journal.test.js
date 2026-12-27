import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeEvent } from "../core/domain/events.js";
import { assertJournal, creerJournalMemoire } from "../core/ports/journal.js";
import { ouvrirJournalSqlite } from "../adapters/sqlite/journal.js";

const ev = (type, payload) => makeEvent(type, payload);
const sqliteDispo = await import("better-sqlite3").then(() => true, () => false);
const opt = { skip: sqliteDispo ? false : "better-sqlite3 non installÃ© (npm install)" };

test("contrat du journal: refuse un adaptateur incomplet", () => {
  assert.throws(() => assertJournal({ append() {} }), /tous\(\) manquant/);
});
test("journal mÃ©moire: conserve l'ordre et refuse un doublon d'identifiant", () => {
  const j = creerJournalMemoire();
  const a = ev("article_cree", { articleId: "A1", niche: "textile", description: "Cardigan" });
  const b = ev("effort_enregistre", { articleId: "A1", phase: "recherche", minutes: 5 });
  j.append(a); j.append(b);
  assert.deepEqual(j.tous().map((e) => e.id), [a.id, b.id]);
  assert.throws(() => j.append(a), /dÃ©jÃ  prÃ©sent/);
});
test("SQLite: aller-retour et conservation aprÃ¨s rÃ©ouverture", opt, async () => {
  const dir = mkdtempSync(join(tmpdir(), "revente-"));
  const f = join(dir, "t.db");
  try {
    const j1 = await ouvrirJournalSqlite(f);
    const a = ev("article_cree", { articleId: "A1", niche: "textile", description: "Cardigan" });
    const b = ev("achat_enregistre", { articleId: "A1", prixCents: 600, taxesCents: 0 });
    j1.append(a); j1.append(b); j1.close();
    const j2 = await ouvrirJournalSqlite(f);
    const lus = j2.tous();
    assert.deepEqual(lus.map((e) => e.id), [a.id, b.id]);
    assert.deepEqual({ ...lus[1].payload }, { articleId: "A1", prixCents: 600, taxesCents: 0 });
    j2.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("SQLite: le journal refuse modification, suppression et doublon", opt, async () => {
  const dir = mkdtempSync(join(tmpdir(), "revente-"));
  try {
    const j = await ouvrirJournalSqlite(join(dir, "t.db"));
    const a = ev("article_cree", { articleId: "A1", niche: "textile", description: "Cardigan" });
    j.append(a);
    assert.throws(() => j.append(a));
    assert.throws(() => j.append(makeEvent("article_cree", { articleId: "A2", niche: "x", description: "y" }, { lieu: "mtl" })), /lieu/);
    j.close();
    const { default: Database } = await import("better-sqlite3");
    const db = new Database(join(dir, "t.db"));
    assert.throws(() => db.prepare("UPDATE evenement SET type = 'x'").run(), /ajout seulement/);
    assert.throws(() => db.prepare("DELETE FROM evenement").run(), /ajout seulement/);
    db.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});