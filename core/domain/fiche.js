// Fiche produit issue de l'analyse des photos (modèle local ou saisie manuelle). Valide, normalise et signale ce qui n'est pas prouvé.
import { normaliser } from "./catalogue.js";

export const GENRES = ["femme", "homme", "enfant", "unisexe", "inconnu"];
export const ETATS = ["neuf", "comme_neuf", "tres_bon", "bon", "acceptable"];
const SYNONYMES_ETAT = { "neuf": "neuf", "new": "neuf", "comme neuf": "comme_neuf", "like new": "comme_neuf", "excellent": "comme_neuf",
  "tres bon": "tres_bon", "very good": "tres_bon", "bon": "bon", "good": "bon", "acceptable": "acceptable", "fair": "acceptable", "usage": "acceptable" };

const texte = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const liste = (v) => (Array.isArray(v) ? v.map((x) => texte(String(x ?? ""))).filter(Boolean) : []);

export function validerFiche(brut) {
  const erreurs = [], avertissements = [];
  if (!brut || typeof brut !== "object" || Array.isArray(brut)) return { fiche: null, erreurs: ["La fiche doit être un objet JSON."], avertissements };
  const type = texte(brut.type);
  if (!type) erreurs.push("Champ « type » manquant (ex.: cardigan, veste de cuir).");
  const genre = GENRES.includes(normaliser(brut.genre)) ? normaliser(brut.genre) : "inconnu";
  const etatBrut = normaliser(brut.etat);
  const etat = ETATS.includes(brut.etat) ? brut.etat : (SYNONYMES_ETAT[etatBrut] ?? null);
  const etiquettes = liste(brut.etiquettes_visibles);
  const lu = normaliser(etiquettes.join(" "));
  const marque = texte(brut.marque);
  const matiere = texte(brut.matiere);
  const confiance = Math.min(1, Math.max(0, Number.isFinite(Number(brut.confiance)) ? Number(brut.confiance) : 0));
  const marqueVerifiee = !!marque && lu.includes(normaliser(marque));
  const matiereVerifiee = !!matiere && /\d\s?%/.test(etiquettes.join(" ")) && normaliser(matiere).split(" ").some((w) => w.length >= 3 && lu.includes(w));
  if (marque && !marqueVerifiee) avertissements.push("Marque non lue sur une étiquette: confirmer avant publication.");
  if (matiere && !matiereVerifiee) avertissements.push("Matière non confirmée par l'étiquette de composition: ne pas l'affirmer (ex. « cachemire ») sans preuve.");
  if (!texte(brut.taille)) avertissements.push("Taille manquante: photographier l'étiquette de taille.");
  if (!etat) avertissements.push("État non précisé.");
  if (confiance < 0.6) avertissements.push("Analyse peu fiable (confiance inférieure à 0,6): revoir les photos.");
  const fiche = {
    type, genre, marque, marqueVerifiee, couleur: texte(brut.couleur), matiere, matiereVerifiee,
    taille: texte(String(brut.taille ?? "")), etat, defauts: liste(brut.defauts),
    mesures: brut.mesures && typeof brut.mesures === "object" ? brut.mesures : null,
    epoque: texte(brut.epoque), etiquettes_visibles: etiquettes, mots_cles: liste(brut.mots_cles),
    confiance, notes: texte(brut.notes),
  };
  return { fiche: erreurs.length ? null : fiche, erreurs, avertissements };
}
