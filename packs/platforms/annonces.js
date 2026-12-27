import { traduireCouleur, traduireMatiere, traduireMesure, avertissementsTraduction } from "../../core/domain/traduction.js";
// Génération du titre, de la description et des exports de chaque plateforme à partir de la fiche produit.
import { facebookCsv } from "./facebook.js";
import { kijijiFiche } from "./kijiji.js";
import { fmt } from "../../core/domain/money.js";

// Limites relevées en décembre 2026 (sources tierces). verifie=false: limite non confirmée, valeur prudente.
export const LIMITES = {
  facebook: { titre: 65, description: 5000, photos: 10, verifie: true, note: "Titre: 99 caractères permis par le formulaire, 65 conseillés; description 5 000 (sources en désaccord: 5 000 à 9 999)." },
  kijiji: { titre: 64, description: 4000, photos: 10, verifie: false, note: "Limites non confirmées." },
  lespac: { titre: 60, description: 2000, photos: 10, verifie: false, note: "Limites non confirmées." },
  poshmark: { titre: 80, description: 1500, photos: 16, verifie: true },
  ebay: { titre: 80, description: 4000, photos: 24, verifie: true, note: "Description: 4 000 retenu (sources: 4 000 à 500 000)." },
  depop: { titre: null, description: 1000, photos: 8, hashtags: 5, verifie: true, note: "Pas de titre: la première ligne de la description en tient lieu." },
  etsy: { titre: 140, description: 10000, photos: 20, verifie: true },
};
const LOCAL = new Set(["facebook", "kijiji", "lespac"]);

const L = {
  fr: { marque: "Marque", taille: "Taille", matiere: "Matière", couleur: "Couleur", etat: "État", defauts: "Défauts", mesures: "Mesures", epoque: "Époque",
    remise: (v) => `Remise en main propre à ${v}.`, expedie: "Expédition avec suivi.", aucunDefaut: "Aucun défaut remarqué sur les photos.",
    etats: { neuf: "Neuf", comme_neuf: "Comme neuf", tres_bon: "Très bon état", bon: "Bon état", acceptable: "État acceptable" },
    genres: { femme: "femme", homme: "homme", enfant: "enfant", unisexe: "unisexe", inconnu: "" } },
  en: { marque: "Brand", taille: "Size", matiere: "Material", couleur: "Color", etat: "Condition", defauts: "Flaws", mesures: "Measurements", epoque: "Era",
    remise: (v) => `Local pickup in ${v}.`, expedie: "Tracked shipping.", aucunDefaut: "No flaws noticed in the photos.",
    etats: { neuf: "New", comme_neuf: "Like new", tres_bon: "Very good condition", bon: "Good condition", acceptable: "Fair condition" },
    genres: { femme: "women's", homme: "men's", enfant: "kids'", unisexe: "unisex", inconnu: "" } },
};
const majuscule = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function construireTitre(fiche, limite, langue = "fr") {
  const t = L[langue];
  const parts = { marque: fiche.marque, type: fiche.type, genre: t.genres[fiche.genre], matiere: fiche.matiere, couleur: fiche.couleur,
    taille: fiche.taille ? `${langue === "fr" ? "taille" : "size"} ${fiche.taille}` : null };
  const assembler = () => majuscule(["marque", "type", "genre", "matiere", "couleur", "taille"].map((k) => parts[k]).filter(Boolean).join(" "));
  let titre = assembler();
  if (!limite) return titre;
  for (const k of ["couleur", "matiere", "genre"]) { if (titre.length <= limite) break; parts[k] = null; titre = assembler(); }
  if (titre.length > limite) {
    const coupe = titre.slice(0, limite);
    titre = coupe.slice(0, Math.max(coupe.lastIndexOf(" "), 1)).trim();
  }
  return titre;
}

export function construireDescription(fiche, plateforme, { langue = "fr", ville = "Montréal" } = {}) {
  const t = L[langue];
  const lignes = [];
  const ajout = (lib, v) => { if (v) lignes.push(`${lib}: ${v}`); };
  ajout(t.marque, fiche.marque); ajout(t.taille, fiche.taille); ajout(t.matiere, traduireMatiere(fiche.matiere, langue).texte); ajout(t.couleur, traduireCouleur(fiche.couleur, langue).texte);
  ajout(t.epoque, fiche.epoque); ajout(t.etat, fiche.etat ? t.etats[fiche.etat] : null);
  if (fiche.mesures) ajout(t.mesures, Object.entries(fiche.mesures).map(([k, v]) => `${traduireMesure(k, langue).texte} ${v}`).join(", "));
  lignes.push(fiche.defauts.length ? `${t.defauts}: ${fiche.defauts.join("; ")}.` : t.aucunDefaut);
  lignes.push(LOCAL.has(plateforme) ? t.remise(ville) : t.expedie);
  return lignes.join("\n");
}

export function genererAnnonce(fiche, plateforme, { prixCents, langue = "fr", ville = "Montréal" } = {}) {
  const lim = LIMITES[plateforme];
  if (!lim) throw new Error(`Plateforme sans modèle d'annonce: ${plateforme}`);
  const avertissements = [];
  let titre = construireTitre(fiche, lim.titre, langue);
  let description = construireDescription(fiche, plateforme, { langue, ville });
  let hashtags = [];
  if (lim.hashtags) {
    hashtags = [...new Set([fiche.type, fiche.marque, ...fiche.mots_cles].filter(Boolean)
      .map((x) => "#" + x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "").toLowerCase()).filter((x) => x.length > 2))].slice(0, lim.hashtags);
  }
  if (!lim.titre) description = `${titre}\n\n${description}${hashtags.length ? `\n\n${hashtags.join(" ")}` : ""}`;
  if (description.length > lim.description) { description = description.slice(0, lim.description - 1).trimEnd() + "…"; avertissements.push("Description tronquée à la limite."); }
  avertissements.push(...avertissementsTraduction(fiche, langue));
  if (!lim.verifie) avertissements.push(`Limites de ${plateforme} non confirmées: ${lim.note ?? ""}`.trim());
  if (prixCents != null && prixCents <= 0) avertissements.push("Prix invalide.");
  return { plateforme, titre: lim.titre ? titre : titre, description, prixCents: prixCents ?? null, etat: fiche.etat, photosMax: lim.photos, hashtags, avertissements };
}

const ETAT_FB = { neuf: "New", comme_neuf: "Used - Like New", tres_bon: "Used - Good", bon: "Used - Good", acceptable: "Used - Fair" };

/** Contenu texte prêt à copier pour une plateforme. */
export function texteAnnonce(a, articleId) {
  return [`PLATEFORME: ${a.plateforme}`, `TITRE: ${a.titre}`, `PRIX: ${a.prixCents != null ? fmt(a.prixCents) : "à fixer"}`, "", "DESCRIPTION:", a.description,
    "", `Réf. ${articleId}`, a.avertissements.length ? `\nÀ VÉRIFIER:\n- ${a.avertissements.join("\n- ")}` : ""].join("\n").trim() + "\n";
}

/** Fichiers à écrire pour un article: nom → contenu. */
export function exportsArticle(articleId, annonces) {
  const fichiers = {};
  for (const a of annonces) {
    if (a.plateforme === "facebook") {
      if (a.prixCents == null) continue;
      fichiers["facebook.csv"] = facebookCsv.exporter([{ id: articleId, titre: a.titre, prixCents: a.prixCents, description: a.description, categorie: "", etat: ETAT_FB[a.etat] ?? "" }]);
    }
    if (a.plateforme === "kijiji" && a.prixCents != null) {
      const f = kijijiFiche.exporter([{ id: articleId, titre: a.titre, prixCents: a.prixCents, description: a.description }])[0];
      fichiers["kijiji-fiche.txt"] = f.champs.map((c) => `${c.libelle}: ${c.valeur}`).join("\n") + `\n\n${f.rappel}\n`;
    }
    fichiers[`${a.plateforme}.txt`] = texteAnnonce(a, articleId);
  }
  return fichiers;
}
