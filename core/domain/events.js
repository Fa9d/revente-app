import { uuidv7 } from "./ids.js";

// Journal d'événements: écriture seule. Une correction est un nouvel événement.
export const SCHEMAS = {
  article_cree: ["articleId", "niche", "description"],
  achat_enregistre: ["articleId", "prixCents", "taxesCents"],
  effort_enregistre: ["articleId", "phase", "minutes"],
  annonce_publiee: ["articleId", "plateforme", "lien"],
  annonce_retiree: ["articleId", "plateforme"],
  vente_confirmee: ["articleId", "plateforme", "prixCents"],
  depense_tournee: ["tourneeId", "libelle", "montantCents"],
  photos_ajoutees: ["articleId", "fichiers"],
  fiche_enregistree: ["articleId", "fiche"],
  prix_vise: ["articleId", "prixCents"],
  estimation_enregistree: ["articleId", "modele", "prixCents"],
  comparable_enregistre: ["description", "prixCents", "source"],
};

export function validateEvent(type, payload) {
  const req = SCHEMAS[type];
  if (!req) throw new Error(`Type d'événement inconnu: ${type}`);
  const manquants = req.filter((k) => payload[k] === undefined || payload[k] === null || payload[k] === "");
  if (manquants.length) throw new Error(`Champs manquants pour ${type}: ${manquants.join(", ")}`);
  for (const k of Object.keys(payload)) if (k.endsWith("Cents") && !Number.isInteger(payload[k])) throw new Error(`${k} doit être un entier (cents)`);
  return true;
}

export function makeEvent(type, payload, { id = uuidv7(), at = new Date().toISOString(), lieu = null, source = "saisie", confiance = 1 } = {}) {
  validateEvent(type, payload);
  return Object.freeze({ id, at, type, lieu, source, confiance, payload: Object.freeze({ ...payload }) });
}

/** Projection: reconstruit l'état des articles à partir du journal. */
export function projectArticles(events) {
  const map = new Map();
  const anomalies = [];
  const get = (id) => {
    if (!map.has(id)) map.set(id, { id, niche: null, description: null, achat: null, vente: null, annonces: {}, effort: {}, effortTotal: 0, photos: [], fiche: null, prixVise: null });
    return map.get(id);
  };
  for (const e of events) {
    const p = e.payload;
    if (e.type === "article_cree") Object.assign(get(p.articleId), { niche: p.niche, description: p.description });
    else if (e.type === "achat_enregistre") get(p.articleId).achat = { prixCents: p.prixCents, taxesCents: p.taxesCents, tourneeId: p.tourneeId ?? null };
    else if (e.type === "effort_enregistre") { const a = get(p.articleId); a.effort[p.phase] = (a.effort[p.phase] || 0) + p.minutes; a.effortTotal += p.minutes; }
    else if (e.type === "annonce_publiee") {
      const a = get(p.articleId);
      if (a.annonces[p.plateforme]?.active) anomalies.push({ type: "doublon", articleId: p.articleId, plateforme: p.plateforme });
      a.annonces[p.plateforme] = { lien: p.lien, active: true };
    } else if (e.type === "annonce_retiree") {
      const a = get(p.articleId);
      if (a.annonces[p.plateforme]) a.annonces[p.plateforme].active = false;
    } else if (e.type === "photos_ajoutees") {
      const a = get(p.articleId);
      for (const f of p.fichiers) if (!a.photos.includes(f)) a.photos.push(f);
    } else if (e.type === "fiche_enregistree") get(p.articleId).fiche = p.fiche;
    else if (e.type === "prix_vise") get(p.articleId).prixVise = p.prixCents;
    else if (e.type === "vente_confirmee") get(p.articleId).vente = { plateforme: p.plateforme, prixCents: p.prixCents, at: e.at };
  }
  for (const a of map.values()) {
    const actives = Object.entries(a.annonces).filter(([, v]) => v.active).map(([k]) => k);
    a.annoncesActives = actives;
    if (a.vente) a.statut = actives.length === 0 ? "ferme" : "vendu_a_retirer";
    else if (actives.length) a.statut = "publie";
    else if (a.achat) a.statut = "achete";
    else a.statut = "cree";
  }
  return { articles: map, anomalies };
}

/** Articles vendus dont au moins une annonce est encore active. */
export const orphelins = (state) =>
  [...state.articles.values()].filter((a) => a.statut === "vendu_a_retirer").map((a) => ({ articleId: a.id, plateformes: a.annoncesActives }));
