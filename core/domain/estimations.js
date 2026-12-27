// Banc d'essai des estimations de valeur: notation des modèles contre les prix réels, et consensus entre modèles.
const mediane = (xs) => { if (!xs.length) return null; const t = [...xs].sort((a, b) => a - b); const m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };

/** Écart relatif signé: positif = le modèle surévalue. */
export const ecartPct = (estimeCents, reelCents) => (estimeCents - reelCents) / reelCents;

/** estimations: [{articleId, modele, prixCents, basCents?, hautCents?, latenceMs?}]; ventes: { articleId: prixReelCents }. */
export function scorerModeles(estimations, ventes) {
  const parModele = new Map();
  for (const e of estimations) {
    const reel = ventes[e.articleId];
    if (!reel || reel <= 0) continue;
    if (!parModele.has(e.modele)) parModele.set(e.modele, []);
    parModele.get(e.modele).push({ ...e, ecart: ecartPct(e.prixCents, reel), reel });
  }
  return [...parModele].map(([modele, l]) => {
    const avecFourchette = l.filter((x) => x.basCents != null && x.hautCents != null);
    return {
      modele, n: l.length,
      erreurAbsMediane: mediane(l.map((x) => Math.abs(x.ecart))),
      biais: mediane(l.map((x) => x.ecart)),
      dansFourchette: avecFourchette.length ? avecFourchette.filter((x) => x.reel >= x.basCents && x.reel <= x.hautCents).length / avecFourchette.length : null,
      latenceMediane: mediane(l.map((x) => x.latenceMs).filter((x) => x != null)),
    };
  }).sort((a, b) => a.erreurAbsMediane - b.erreurAbsMediane);
}

/** Consensus pour un article: médiane des estimations et drapeau «à vérifier» si les modèles divergent. */
export function consensus(estimationsArticle, { seuilEcart = 0.35 } = {}) {
  const prix = estimationsArticle.map((e) => e.prixCents);
  if (!prix.length) return { medianeCents: null, ecart: null, aVerifier: true, raison: "Aucune estimation." };
  const med = mediane(prix);
  if (prix.length < 2) return { medianeCents: med, ecart: null, aVerifier: true, raison: "Un seul modèle: aucune comparaison possible." };
  const ecart = (Math.max(...prix) - Math.min(...prix)) / med;
  return ecart > seuilEcart
    ? { medianeCents: med, ecart, aVerifier: true, raison: `Les modèles divergent de ${Math.round(ecart * 100)} %.` }
    : { medianeCents: med, ecart, aVerifier: false, raison: null };
}
/** Estimations du journal; si un modèle est réinterrogé pour un article, la plus récente remplace l'ancienne. */
export function estimationsDuJournal(events) {
  const m = new Map();
  for (const e of events) {
    if (e.type !== "estimation_enregistree") continue;
    const p = e.payload;
    m.set(`${p.articleId}|${p.modele}`, { articleId: p.articleId, modele: p.modele, prixCents: p.prixCents, basCents: p.basCents ?? null, hautCents: p.hautCents ?? null, latenceMs: p.latenceMs ?? null, version: p.version ?? null, at: e.at });
  }
  return [...m.values()];
}

/** Prix réels de vente par article (la dernière confirmation l'emporte). */
export function ventesReelles(events) {
  const v = {};
  for (const e of events) if (e.type === "vente_confirmee") v[e.payload.articleId] = e.payload.prixCents;
  return v;
}