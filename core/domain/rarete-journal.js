import { classer } from "./rarete.js";

const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/** Clé de modèle: "marque|type" sans casse ni accents. Null si l'un des deux manque. */
export function cleModele(marque, type) {
  if (!marque || !type) return null;
  return norm(marque) + "|" + norm(type);
}

/** Regroupe les ventes confirmées par modèle. Les articles vendus sans fiche sont listés à part. */
export function ventesParModele(state) {
  const groupes = new Map();
  const sansFiche = [];
  for (const a of state.articles.values()) {
    if (!a.vente) continue;
    const cle = cleModele(a.fiche?.marque, a.fiche?.type);
    if (!cle) { sansFiche.push(a.id); continue; }
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push({ prixCents: a.vente.prixCents, date: a.vente.at, plateforme: a.vente.plateforme, articleId: a.id });
  }
  return { groupes, sansFiche };
}

/** Classe un modèle précis à partir des ventes du journal. */
export function classerModele(state, marque, type, opts = {}) {
  const cle = cleModele(marque, type);
  const ventes = (cle && ventesParModele(state).groupes.get(cle)) || [];
  return { cle, plateformes: [...new Set(ventes.map((v) => v.plateforme))], ...classer(ventes, opts) };
}

/** Classe tous les modèles déjà vendus. */
export function classerTous(state, opts = {}) {
  const { groupes, sansFiche } = ventesParModele(state);
  const modeles = [...groupes.entries()].map(([cle, ventes]) => ({
    cle,
    plateformes: [...new Set(ventes.map((v) => v.plateforme))],
    ...classer(ventes, opts),
  }));
  return { modeles, sansFiche };
}