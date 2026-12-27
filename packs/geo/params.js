// ParamÃ¨tres de dÃ©part. Chaque ligne est versionnÃ©e et datÃ©e: pour changer une rÃ¨gle, ajoutez une ligne (version + 1), ne modifiez pas l'ancienne.
// Montants en cents. validAu: null = encore en vigueur.
export const PARAMETRES = [
  { cle: "marge_min_pct", valeur: 0.30, portee: "noyau", idPortee: null, version: 1, validDu: "2027-01-01", validAu: null, source: "choix initial, Ã  recalibrer avec le pilote" },
  { cle: "valeur_temps_cents_h", valeur: 2000, portee: "noyau", idPortee: null, version: 1, validDu: "2027-01-01", validAu: null, source: "choix initial" },
  { cle: "tps", valeur: 0.05, portee: "pays", idPortee: "ca", version: 1, validDu: "2008-01-01", validAu: null, source: "taux fÃ©dÃ©ral" },
  { cle: "tvq", valeur: 0.09975, portee: "province", idPortee: "qc", version: 1, validDu: "2013-01-01", validAu: null, source: "taux quÃ©bÃ©cois; l'abolition sur l'usagÃ© est annoncÃ©e mais non en vigueur (rÃ¨gles attendues en janvier 2027)" },
  { cle: "seuil_petit_fournisseur_cents", valeur: 3000000, portee: "pays", idPortee: "ca", version: 1, validDu: "2008-01-01", validAu: null, source: "30 000 $ sur un trimestre ou quatre trimestres consÃ©cutifs" },
  { cle: "frais_plateforme_pct", valeur: 0, portee: "plateforme", idPortee: "facebook_main_propre", version: 1, validDu: "2027-01-01", validAu: null, source: "Ã  vÃ©rifier" },
  { cle: "frais_plateforme_pct", valeur: 0, portee: "plateforme", idPortee: "kijiji", version: 1, validDu: "2027-01-01", validAu: null, source: "Ã  vÃ©rifier (options payantes possibles)" },
];
// Pour ajouter l'abolition de la TVQ sur l'usagÃ© quand les rÃ¨gles seront publiÃ©es:
// { cle: "tvq", valeur: 0, portee: "niche", ... } ou une rÃ¨gle d'admissibilitÃ© dÃ©diÃ©e, avec validDu = date d'entrÃ©e en vigueur.
