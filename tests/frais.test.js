import test from "node:test";
import assert from "node:assert/strict";
import { PLATEFORMES_FRAIS as P } from "../packs/platforms/frais.js";
import { fraisPlateforme, netPlateforme, prixMinimal } from "../core/domain/frais.js";

test("chaque plateforme déclare un nom, un mode et son état de vérification", () => {
  for (const [id, s] of Object.entries(P)) {
    assert.ok(s.nom, id);
    assert.ok(["local", "etiquette_acheteur", "vendeur_expedie"].includes(s.mode), id);
    assert.equal(typeof s.verifie, "boolean", id);
  }
});

test("les ventes locales n'ont aucun frais et l'expédition est ignorée", () => {
  for (const id of ["facebook", "kijiji", "lespac"]) {
    const r = netPlateforme(P[id], { prixCents: 2800, expeditionFactureeCents: 1000, expeditionReelleCents: 900 });
    assert.equal(r.total, 0, id);
    assert.equal(r.net, 2800, id);
  }
});

test("Poshmark: forfait de 3,95 $ sous 20 $, 20 % dès 20 $", () => {
  assert.equal(fraisPlateforme(P.poshmark, { prixCents: 1500 }).commission, 395);
  assert.equal(fraisPlateforme(P.poshmark, { prixCents: 1999 }).commission, 395);
  assert.equal(fraisPlateforme(P.poshmark, { prixCents: 2000 }).commission, 400);
});

test("net d'une vente à 28 $ (barèmes de décembre 2026, taxes sur les frais incluses)", () => {
  assert.equal(netPlateforme(P.poshmark, { prixCents: 2800 }).net, 2156);
  assert.equal(netPlateforme(P.ebay, { prixCents: 2800 }).net, 2316);
  assert.equal(netPlateforme(P.depop, { prixCents: 2800 }).net, 2350);
  assert.equal(netPlateforme(P.etsy, { prixCents: 2800 }).net, 2417);
});

test("les aléas réduisent le net et l'expédition réelle s'ajoute aux coûts", () => {
  assert.equal(netPlateforme(P.facebook, { prixCents: 4000, aleasPct: 0.05 }).netApresAleas, 3800);
  const a = netPlateforme(P.ebay, { prixCents: 2800, expeditionFactureeCents: 1000, expeditionReelleCents: 1000 });
  assert.equal(a.net, a.prixClient - a.total - 1000);
  assert.equal(a.prixClient, 3800);
});

test("prix minimal pour un coût de 8 $ et un rendement de 100 % (aléas 5 %)", () => {
  const attendu = { facebook: 1684, kijiji: 1684, lespac: 1684, poshmark: 2221, ebay: 2074, depop: 2039, etsy: 1989, shopify: 1769 };
  for (const [id, cents] of Object.entries(attendu)) {
    const p = prixMinimal(P[id], { coutCents: 800, roi: 1, aleasPct: 0.05 });
    assert.equal(p, cents, id);
    assert.ok(netPlateforme(P[id], { prixCents: p, aleasPct: 0.05 }).netApresAleas >= 1600, id);
  }
});

test("un prix minimal plus élevé est demandé quand les frais augmentent", () => {
  const f = prixMinimal(P.facebook, { coutCents: 800, aleasPct: 0.05 });
  assert.ok(prixMinimal(P.ebay, { coutCents: 800, aleasPct: 0.05 }) > f);
  assert.ok(prixMinimal(P.poshmark, { coutCents: 800, aleasPct: 0.05 }) > f);
});