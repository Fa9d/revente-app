import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
test("le schÃ©ma SQL existe et interdit les doublons d'annonces actives", () => {
  assert.ok(existsSync("db/schema.sql"));
  assert.match(readFileSync("db/schema.sql", "utf8"), /uq_annonce_active/);
});
