// Paramètres de départ. Chaque ligne est versionnée et datée: pour changer une règle, ajoutez une ligne (version + 1), ne modifiez pas l'ancienne.
// Montants en cents. validAu: null = encore en vigueur.
export const PARAMETRES = [
  { cle: "marge_min_pct", valeur: 0.30, portee: "noyau", idPortee: null, version: 1, validDu: "2027-01-01", validAu: null, source: "choix initial, à recalibrer avec le pilote" },
  { cle: "valeur_temps_cents_h", valeur: 2000, portee: "noyau", idPortee: null, version: 1, validDu: "2027-01-01", validAu: null, source: "choix initial" },
  { cle: "tps", valeur: 0.05, portee: "pays", idPortee: "ca", version: 1, validDu: "2008-01-01", validAu: null, source: "taux fédéral" },
  { cle: "tvq", valeur: 0.09975, portee: "province", idPortee: "qc", version: 1, validDu: "2013-01-01", validAu: null, source: "taux québécois; l'abolition sur l'usagé est annoncée mais non en vigueur (règles attendues en janvier 2027)" },
  { cle: "seuil_petit_fournisseur_cents", valeur: 3000000, portee: "pays", idPortee: "ca", version: 1, validDu: "2008-01-01", validAu: null, source: "30 000 $ sur un trimestre ou quatre trimestres consécutifs" },
  { cle: "frais_plateforme_pct", valeur: 0, portee: "plateforme", idPortee: "facebook_main_propre", version: 1, validDu: "2027-01-01", validAu: null, source: "à vérifier" },
  { cle: "frais_plateforme_pct", valeur: 0, portee: "plateforme", idPortee: "kijiji", version: 1, validDu: "2027-01-01", validAu: null, source: "à vérifier (options payantes possibles)" },
];
// Pour ajouter l'abolition de la TVQ sur l'usagé quand les règles seront publiées:
// { cle: "tvq", valeur: 0, portee: "niche", ... } ou une règle d'admissibilité dédiée, avec validDu = date d'entrée en vigueur.
