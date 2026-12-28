import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { estEchu, planNettoyage, appliquerNettoyage } from "../packs/photos/nettoyage.js";

const MAINTENANT = new Date("2026-12-28T12:00:00Z");

async function racineAvec(articles) {
  const racine = await mkdtemp(path.join(tmpdir(), "nt-"));
  for (const [id, { web = true } = {}] of Object.entries(articles)) {
    await mkdir(path.join(racine, id, "web"), { recursive: true });
    await writeFile(path.join(racine, id, "1.jpg"), "x");
    if (web) await writeFile(path.join(racine, id, "web", "1.webp"), "x");
  }
  return racine;
}

test("rétention: exactement 60 jours est échu, 59 ne l'est pas", () => {
  assert.equal(estEchu("2026-10-29T12:00:00Z", MAINTENANT, 60), true);
  assert.equal(estEchu("2026-10-30T12:00:00Z", MAINTENANT, 60), false);
  assert.throws(() => estEchu("pas une date", MAINTENANT), /invalide/);
});

test("plan: un article vendu depuis plus de 60 jours avec version réduite est à supprimer", async () => {
  const racine = await racineAvec({ "A-0001": {} });
  const plan = await planNettoyage([{ id: "A-0001", venduLe: "2026-10-01" }], { racine, maintenant: MAINTENANT });
  assert.deepEqual(plan.aSupprimer, [path.join(racine, "A-0001", "1.jpg")]);
  assert.deepEqual(plan.conserves, []);
});

test("plan: récent, non vendu, rare ou sans version réduite = conservé avec raison", async () => {
  const racine = await racineAvec({ "A-0002": {}, "A-0003": {}, "A-0004": {}, "A-0005": { web: false } });
  const plan = await planNettoyage([
    { id: "A-0002", venduLe: "2026-12-20" },
    { id: "A-0003", venduLe: null },
    { id: "A-0004", venduLe: "2026-01-01" },
    { id: "A-0005", venduLe: "2026-01-01" },
  ], { racine, maintenant: MAINTENANT, rares: new Set(["A-0004"]) });
  assert.deepEqual(plan.aSupprimer, []);
  assert.deepEqual(plan.conserves.map((c) => c.id), ["A-0002", "A-0003", "A-0004", "A-0005"]);
  assert.match(plan.conserves[3].raison, /version réduite manquante/);
});

test("appliquer: supprime les originaux, garde la version réduite", async () => {
  const racine = await racineAvec({ "A-0001": {} });
  const plan = await planNettoyage([{ id: "A-0001", venduLe: "2026-10-01" }], { racine, maintenant: MAINTENANT });
  assert.equal(await appliquerNettoyage(plan), 1);
  await assert.rejects(stat(path.join(racine, "A-0001", "1.jpg")));
  await stat(path.join(racine, "A-0001", "web", "1.webp"));
});

test("un identifiant qui sort du dossier est refusé", async () => {
  const racine = await racineAvec({});
  await assert.rejects(planNettoyage([{ id: "../x", venduLe: "2026-01-01" }], { racine, maintenant: MAINTENANT }), /invalide/);
});
