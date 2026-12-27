import { mulRate, ceilSafe, floorSafe } from "./money.js";

/** RÃ©partit un montant entier sur des Ã©lÃ©ments au prorata d'un poids, sans perdre un seul cent. */
export function allocateByWeight(totalCents, items) {
  if (!Number.isInteger(totalCents) || totalCents < 0) throw new RangeError("totalCents doit Ãªtre un entier >= 0");
  const out = {};
  if (items.length === 0) return out;
  const W = items.reduce((a, i) => a + i.weight, 0);
  const rows = items.map((i) => {
    const exact = W > 0 ? (totalCents * i.weight) / W : totalCents / items.length;
    const f = Math.floor(exact + 1e-9);
    return { id: i.id, f, rem: exact - f };
  });
  let left = totalCents - rows.reduce((a, r) => a + r.f, 0);
  [...rows].sort((a, b) => b.rem - a.rem).forEach((r) => {
    out[r.id] = r.f + (left > 0 ? 1 : 0);
    if (left > 0) left -= 1;
  });
  return out;
}

export const coutComplet = ({ achat, taxes = 0, remise = 0, emballage = 0, partTournee = 0 }) =>
  achat + taxes + remise + emballage + partTournee;

/** Prix minimal de vente: couvre le coÃ»t complet, la marge minimale, les frais de plateforme et la livraison. */
export function prixPlancher({ cout, margeMinPct, fraisPct = 0, fraisFixes = 0, livraison = 0 }) {
  if (fraisPct >= 1) throw new RangeError("fraisPct doit Ãªtre < 1");
  return ceilSafe((cout * (1 + margeMinPct) + fraisFixes + livraison) / (1 - fraisPct));
}

export const netRecu = ({ prix, fraisPct = 0, fraisFixes = 0, livraison = 0 }) =>
  prix - mulRate(prix, fraisPct) - fraisFixes - livraison;

export const margeReelle = ({ net, cout }) => net - cout;

/** Marge par heure travaillÃ©e, en cents. Null si le temps est inconnu. */
export function tauxHoraire(margeCents, minutes) {
  if (!minutes || minutes <= 0) return null;
  return Math.round(margeCents / (minutes / 60));
}

/**
 * Prix d'achat maximal acceptable en magasin.
 * revente: prix de revente prudent (quartile bas). Le net aprÃ¨s frais doit couvrir
 * (coÃ»t complet) x (1 + marge minimale).
 */
export function prixAchatMax({ revente, fraisPct = 0, fraisFixes = 0, livraison = 0,
  remise = 0, emballage = 0, partTournee = 0, margeMinPct, tauxTaxesAchat = 0 }) {
  const p = revente;
  const net = netRecu({ prix: p, fraisPct, fraisFixes, livraison });
  const coutMax = net / (1 + margeMinPct);
  const a = floorSafe((coutMax - remise - emballage - partTournee) / (1 + tauxTaxesAchat));
  return Math.max(0, a);
}

/** CoÃ»t complet d'un trajet: frais directs + temps valorisÃ© + pÃ©nalitÃ© d'effort. */
export const coutTrajet = ({ fraisDirects, dureeHeures, valeurTempsParHeure, penaliteEffort = 0 }) =>
  fraisDirects + Math.round(dureeHeures * valeurTempsParHeure) + penaliteEffort;

/** Une tournÃ©e est rentable si la somme des marges attendues couvre les frais et le profit cible. */
export function seuilTournee({ fraisTournee, margesBrutesAttendues, profitCible = 0 }) {
  const total = margesBrutesAttendues.reduce((a, b) => a + b, 0);
  const requis = fraisTournee + profitCible;
  return { atteint: total >= requis, manque: Math.max(0, requis - total), pourcentage: requis > 0 ? total / requis : 1 };
}

/** RÃ©sume l'effort par phase (minutes) et, si le profit est connu, le rapport minutes par dollar de marge. */
export function indiceEffort(phases, margeCents = null) {
  const total = Object.values(phases).reduce((a, b) => a + b, 0);
  return { totalMinutes: total, parPhase: phases,
    minutesParDollar: margeCents && margeCents > 0 ? total / (margeCents / 100) : null };
}

/** DÃ©cision d'achat en magasin Ã  partir du prix demandÃ©, du plafond et de la confiance de l'estimation. */
export function decisionAchat({ prixDemande, aMax, confiance, seuilConfiance = 0.5, pariMax = 0 }) {
  if (prixDemande > aMax) return { decision: "laisser", raison: "Prix demandÃ© au-dessus du maximum rentable." };
  if (confiance >= seuilConfiance) return { decision: "acheter", raison: "Sous le maximum, estimation fiable." };
  if (prixDemande <= pariMax) return { decision: "pari_borne", raison: "Estimation incertaine, mais la perte possible est bornÃ©e." };
  return { decision: "investiguer", raison: "Estimation incertaine: vÃ©rifier marquages, matiÃ¨re et comparables avant d'acheter." };
}
