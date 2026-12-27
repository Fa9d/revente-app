// RÃ©solution hiÃ©rarchique de paramÃ¨tres versionnÃ©s.
// PortÃ©e la plus prÃ©cise d'abord. Une ligne: { cle, valeur, portee, idPortee, version, validDu, validAu, source }
export const ORDRE_PORTEES = ["plateforme", "niche", "ville", "province", "pays", "noyau"];

export function resolve(lignes, cle, contexte, date) {
  const d = new Date(date).getTime();
  for (const portee of ORDRE_PORTEES) {
    const idCtx = portee === "noyau" ? null : contexte[portee];
    if (portee !== "noyau" && !idCtx) continue;
    const candidats = lignes.filter((l) => l.cle === cle && l.portee === portee &&
      (portee === "noyau" || l.idPortee === idCtx) &&
      new Date(l.validDu).getTime() <= d && (!l.validAu || d < new Date(l.validAu).getTime()));
    if (candidats.length) {
      candidats.sort((a, b) => b.version - a.version);
      return candidats[0];
    }
  }
  return null;
}

export function valeur(lignes, cle, contexte, date) {
  const l = resolve(lignes, cle, contexte, date);
  if (!l) throw new Error(`ParamÃ¨tre introuvable: ${cle}`);
  return l.valeur;
}
