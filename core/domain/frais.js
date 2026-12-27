// Frais de plateforme, net reçu et prix minimal. Montants en cents; taux en nombres (0.136 = 13,6 %).
import { mulRate } from "./money.js";

export const TAUX_TAXES_FRAIS_DEFAUT = 0.14975; // TPS 5 % + TVQ 9,975 % appliquées aux frais payants
const n = (x) => x ?? 0;

export function fraisPlateforme(spec, { prixCents, expeditionCents = 0 }, tauxTaxes = TAUX_TAXES_FRAIS_DEFAUT) {
  const exp = spec.mode === "vendeur_expedie" ? expeditionCents : 0;
  const sousSeuil = n(spec.seuilCents) > 0 && prixCents < spec.seuilCents;
  const commission = sousSeuil
    ? n(spec.fraisSousSeuilCents)
    : mulRate(prixCents + (spec.commissionSurExpedition ? exp : 0), n(spec.commissionPct));
  const traitement = mulRate(prixCents + exp, n(spec.traitementPct)) + n(spec.traitementFixeCents);
  const reglementaire = mulRate(prixCents + exp, n(spec.reglementairePct));
  const fixes = n(spec.fraisCommandeCents) + n(spec.inscriptionCents);
  const avantTaxes = commission + traitement + reglementaire + fixes;
  const taxes = spec.taxesSurFrais ? mulRate(avantTaxes, tauxTaxes) : 0;
  return { commission, traitement, reglementaire, fixes, avantTaxes, taxes, total: avantTaxes + taxes };
}

export function netPlateforme(spec, { prixCents, expeditionFactureeCents = 0, expeditionReelleCents = 0, aleasPct = 0 }, tauxTaxes) {
  const expedie = spec.mode === "vendeur_expedie";
  const facturee = expedie ? expeditionFactureeCents : 0;
  const reelle = expedie ? expeditionReelleCents : 0;
  const f = fraisPlateforme(spec, { prixCents, expeditionCents: facturee }, tauxTaxes);
  const aleas = mulRate(prixCents, aleasPct);
  const net = prixCents + facturee - f.total - reelle;
  return { ...f, expeditionFacturee: facturee, expeditionReelle: reelle, aleas, net, netApresAleas: net - aleas, prixClient: prixCents + facturee };
}

/** Plus petit prix tel que ce prix et tous les prix supérieurs couvrent le coût complet avec le rendement visé. */
export function prixMinimal(spec, { coutCents, roi = 1, aleasPct = 0, expeditionFactureeCents = 0, expeditionReelleCents = 0, maxCents = 500000 }, tauxTaxes) {
  const cible = Math.ceil(coutCents * (1 + roi) - 1e-9);
  const ok = (p) => netPlateforme(spec, { prixCents: p, expeditionFactureeCents, expeditionReelleCents, aleasPct }, tauxTaxes).netApresAleas >= cible;
  let p = Math.max(1, cible - expeditionFactureeCents - 1);
  while (p <= maxCents) {
    if (!ok(p)) { p += 1; continue; }
    let q = p + 1, echec = null;
    for (; q <= p + 3000 && q <= maxCents; q++) if (!ok(q)) { echec = q; break; }
    if (echec === null) return p;
    p = echec + 1;
  }
  return null;
}
