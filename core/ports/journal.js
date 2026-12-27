// Port du journal d'Ã©vÃ©nements: ajout seulement, relecture dans l'ordre d'insertion.
// Tout adaptateur (mÃ©moire, SQLite, PostgreSQL) doit offrir: append(evenement), tous(), close().
export function assertJournal(j) {
  for (const k of ["append", "tous", "close"]) {
    if (typeof j?.[k] !== "function") throw new Error(`Journal invalide: ${k}() manquant`);
  }
  return j;
}

/** Journal en mÃ©moire: sert aux tests et aux essais, rien n'est conservÃ© Ã  la fin du programme. */
export function creerJournalMemoire(initial = []) {
  const liste = [...initial];
  return assertJournal({
    append(e) {
      if (liste.some((x) => x.id === e.id)) throw new Error(`Ã‰vÃ©nement dÃ©jÃ  prÃ©sent: ${e.id}`);
      liste.push(e);
      return e;
    },
    tous: () => [...liste],
    close() {},
  });
}