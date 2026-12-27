// Ports: contrats que le domaine exige. Chaque module (lieu, niche, plateforme, collecteur) en fournit une implÃ©mentation.
/**
 * @typedef {Object} ExporteurDePlateforme
 * @property {string} id
 * @property {(articles:Array)=>string|Object} exporter  Produit un fichier ou une fiche de saisie.
 * @property {boolean} automatisable  Faux si la publication reste manuelle (ex. Kijiji).
 */
/**
 * @typedef {Object} SourceDeComparables
 * @property {string} id
 * @property {()=>Promise<Array<{date:string,prixCents:number,etat:string,plateforme:string,licence:string}>>} lire
 */
/** VÃ©rifie qu'un adaptateur respecte le contrat minimal d'un exporteur. */
export function assertExporteur(x) {
  for (const k of ["id", "exporter", "automatisable"]) if (!(k in x)) throw new Error(`Exporteur invalide: ${k} manquant`);
  if (typeof x.exporter !== "function") throw new Error("Exporteur invalide: exporter doit Ãªtre une fonction");
  return x;
}
