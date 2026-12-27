import { mkdirSync, existsSync, renameSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const p2 = (n) => String(n).padStart(2, "0");
export const horodatage = (d = new Date()) =>
  `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
export const nomSauvegarde = (d = new Date()) => `revente-${horodatage(d)}.db`;

async function charger() {
  try {
    return (await import("better-sqlite3")).default;
  } catch {
    throw new Error("better-sqlite3 n'est pas installé. Lancez: npm install");
  }
}

export async function verifierBase(chemin) {
  const Database = await charger();
  const db = new Database(chemin, { fileMustExist: true });
  try {
    const verdict = db.pragma("integrity_check", { simple: true });
    if (verdict !== "ok") throw new Error(`Base corrompue (${chemin}): ${verdict}`);
    const { n } = db.prepare("SELECT COUNT(*) AS n FROM evenement").get();
    return { evenements: n };
  } finally {
    db.close();
  }
}

export async function sauvegarderBase(source, dossier, date = new Date()) {
  if (!existsSync(source)) throw new Error(`Aucune base à sauvegarder: ${source}`);
  const Database = await charger();
  mkdirSync(dossier, { recursive: true });
  const cible = resolve(join(dossier, nomSauvegarde(date)));
  if (existsSync(cible)) throw new Error(`Sauvegarde déjà existante: ${cible}`);
  const db = new Database(source, { fileMustExist: true });
  try {
    db.exec(`VACUUM INTO '${cible.replaceAll("'", "''")}'`);
  } finally {
    db.close();
  }
  const { evenements } = await verifierBase(cible);
  return { chemin: cible, evenements };
}

export async function restaurerBase(copie, cible, { verifier = verifierBase, date = new Date() } = {}) {
  if (!existsSync(copie)) throw new Error(`Copie introuvable: ${copie}`);
  await verifier(copie);
  const stamp = horodatage(date);
  const miseDeCote = [];
  for (const ext of ["", "-wal", "-shm"]) {
    const f = cible + ext;
    if (existsSync(f)) {
      const dest = `${f}.avant-restauration-${stamp}`;
      renameSync(f, dest);
      miseDeCote.push(dest);
    }
  }
  mkdirSync(dirname(resolve(cible)), { recursive: true });
  copyFileSync(copie, cible);
  const { evenements } = await verifier(cible);
  return { evenements, miseDeCote };
}