// Recherche dans le catalogue de marques et calcul des plafonds d'achat. Fonctions pures: les données sont passées en paramètre.
export const normaliser = (s) =>
  String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const estMatiereOuNiche = (m) => ["Matière", "T-shirts concert", "Peluches", "T-shirts"].includes(m.categorie);

/** Marques et matières dont un alias apparaît dans le texte (mots entiers). Les marques passent avant les matières. */
export function chercher(marques, texte) {
  const q = ` ${normaliser(texte)} `;
  if (q.trim().length < 2) return [];
  const trouves = [];
  for (const m of marques) {
    let meilleur = 0;
    for (const a of m.alias ?? []) {
      if (a.length >= 2 && q.includes(` ${a} `)) meilleur = Math.max(meilleur, a.length);
    }
    if (meilleur) trouves.push({ marque: m, score: meilleur });
  }
  return trouves
    .sort((x, y) => Number(estMatiereOuNiche(x.marque)) - Number(estMatiereOuNiche(y.marque)) || y.score - x.score)
    .map((x) => x.marque);
}

/** Plafond d'achat prudent (25 % du prix connu le plus bas) et optimiste (33 % du plus haut), en cents CAD. */
export function plafonds(m, taux, { prudentPct = 0.25, optimistePct = 0.33 } = {}) {
  const p = m.prix ?? {};
  const v = [];
  if (p.qc != null) v.push(p.qc * 100);
  for (const [k, t] of [["frBas", "eurCad"], ["frHaut", "eurCad"], ["usBas", "usdCad"], ["usHaut", "usdCad"]])
    if (p[k] != null) v.push(p[k] * taux[t] * 100);
  if (!v.length) return null;
  const bas = Math.min(...v), haut = Math.max(...v);
  return { refBasCents: Math.round(bas), refHautCents: Math.round(haut), prudentCents: Math.floor(bas * prudentPct), optimisteCents: Math.floor(haut * optimistePct) };
}

export function verdictAchat(prixDemandeCents, pl) {
  if (!pl) return { decision: "inconnu", raison: "Aucun prix de référence: chercher des ventes comparables avant d'acheter." };
  if (prixDemandeCents <= pl.prudentCents) return { decision: "acheter", raison: "Sous le plafond prudent." };
  if (prixDemandeCents <= pl.optimisteCents) return { decision: "investiguer", raison: "Entre les plafonds prudent et optimiste: vérifier les ventes comparables et l'état." };
  return { decision: "laisser", raison: "Au-dessus du plafond optimiste." };
}
