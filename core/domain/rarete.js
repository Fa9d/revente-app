import { summarize, filtrerAberrants, median } from "./stats.js";

export const CONFIG_RARETE = {
  minVentes: 3,
  fenetreRareMois: 24,
  recentMois: 12,
  ratioException: 3,
};

const MOIS_MS = 30.44 * 24 * 3600 * 1000;

/**
 * Classe un produit selon son historique de ventes.
 * ventes: [{ prixCents, date }]  signaux: ["collab", "edition limitee", ...]
 * Classes: inconnu | exception | rare | courant | exceptionnel.
 * Les valeurs extrêmes ne sont jamais supprimées: elles sont listées et restent dans `resume`.
 */
export function classer(ventes = [], { now = new Date(), signaux = [], config = {} } = {}) {
  const cfg = { ...CONFIG_RARETE, ...config };
  const t0 = new Date(now).getTime();
  const vs = ventes
    .filter((v) => Number.isFinite(v.prixCents))
    .map((v) => ({ prixCents: v.prixCents, t: v.date ? new Date(v.date).getTime() : NaN }));
  const prix = vs.map((v) => v.prixCents);
  const datees = vs.filter((v) => Number.isFinite(v.t));
  const derniereT = datees.length ? Math.max(...datees.map((v) => v.t)) : null;
  const moisDepuisDerniere = derniereT === null ? null : (t0 - derniereT) / MOIS_MS;
  const gardes = filtrerAberrants(prix);
  const set = new Set(gardes);
  const extremes = prix.filter((p) => !set.has(p));
  const n = prix.length;
  const base = {
    n,
    derniereVente: derniereT === null ? null : new Date(derniereT).toISOString().slice(0, 10),
    moisDepuisDerniere: moisDepuisDerniere === null ? null : Math.round(moisDepuisDerniere * 10) / 10,
    resume: summarize(prix),
    resumeRobuste: summarize(gardes),
    extremes,
  };
  const raisons = [];
  if (signaux.length > 0) {
    return { ...base, classe: "exceptionnel", raisons: signaux.map((s) => "signal: " + s) };
  }
  if (n === 0) return { ...base, classe: "inconnu", raisons: ["aucune vente connue"] };
  const med = median(prix);
  const max = Math.max(...prix);
  if (n === 1) return { ...base, classe: "exception", raisons: ["vente unique"] };
  if (med > 0 && max > cfg.ratioException * med) {
    return { ...base, classe: "exception", raisons: ["vente max > " + cfg.ratioException + " x médiane"] };
  }
  const dansFenetre = vs.filter((v) => !Number.isFinite(v.t) || (t0 - v.t) / MOIS_MS <= cfg.fenetreRareMois).length;
  if (dansFenetre < cfg.minVentes) raisons.push("moins de " + cfg.minVentes + " ventes sur " + cfg.fenetreRareMois + " mois");
  if (moisDepuisDerniere !== null && moisDepuisDerniere > cfg.recentMois) raisons.push("aucune vente depuis plus de " + cfg.recentMois + " mois");
  if (raisons.length > 0) return { ...base, classe: "rare", raisons };
  return { ...base, classe: "courant", raisons: ["ventes régulières et récentes"] };
}