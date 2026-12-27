import test from "node:test";
import assert from "node:assert/strict";
import { makeEvent } from "../core/domain/events.js";
import { estimationsDuJournal, ventesReelles, scorerModeles } from "../core/domain/estimations.js";

test("une estimation valide est acceptée, une estimation incomplète ou non entière est refusée", () => {
  assert.doesNotThrow(() => makeEvent("estimation_enregistree", { articleId: "A", modele: "gemini", prixCents: 2200, basCents: 1800, hautCents: 2500 }));
  assert.throws(() => makeEvent("estimation_enregistree", { articleId: "A", prixCents: 2200 }), /modele/);
  assert.throws(() => makeEvent("estimation_enregistree", { articleId: "A", modele: "qwen", prixCents: 22.5 }), /entier/);
});

test("un comparable exige description, prix et source", () => {
  assert.doesNotThrow(() => makeEvent("comparable_enregistre", { description: "Chandail Nike gris M", prixCents: 2500, source: "poshmark" }));
  assert.throws(() => makeEvent("comparable_enregistre", { description: "x", prixCents: 2500 }), /source/);
});

test("la plus récente estimation d'un modèle pour un article remplace l'ancienne", () => {
  const ev = [
    makeEvent("estimation_enregistree", { articleId: "A", modele: "gemini", prixCents: 2200 }),
    makeEvent("estimation_enregistree", { articleId: "A", modele: "qwen", prixCents: 3000 }),
    makeEvent("estimation_enregistree", { articleId: "A", modele: "gemini", prixCents: 2300 }),
  ];
  const r = estimationsDuJournal(ev);
  assert.equal(r.length, 2);
  assert.equal(r.find((x) => x.modele === "gemini").prixCents, 2300);
});

test("du journal au classement: ventes réelles contre estimations", () => {
  const ev = [
    makeEvent("estimation_enregistree", { articleId: "A", modele: "gemini", prixCents: 2200 }),
    makeEvent("estimation_enregistree", { articleId: "A", modele: "qwen", prixCents: 3000 }),
    makeEvent("vente_confirmee", { articleId: "A", plateforme: "poshmark", prixCents: 2000 }),
  ];
  const r = scorerModeles(estimationsDuJournal(ev), ventesReelles(ev));
  assert.deepEqual(r.map((x) => x.modele), ["gemini", "qwen"]);
});