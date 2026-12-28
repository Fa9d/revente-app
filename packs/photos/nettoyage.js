import { readdir, rm } from "node:fs/promises";
import path from "node:path";

const EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic"]);
const ID = /^[A-Za-z0-9_-]+$/;
const JOUR = 86400000;

export function estEchu(venduLe, maintenant, jours = 60) {
  const t = Date.parse(venduLe);
  if (Number.isNaN(t)) throw new Error(`Date de vente invalide: ${venduLe}`);
  return maintenant.getTime() - t >= jours * JOUR;
}

const lire = async (dossier, opts) => {
  try { return await readdir(dossier, opts); } catch (e) { if (e.code === "ENOENT") return null; throw e; }
};

/** Calcule ce qui peut être supprimé, sans rien supprimer. articles: [{ id, venduLe }] */
export async function planNettoyage(articles, { racine, maintenant = new Date(), jours = 60, rares = new Set() }) {
  const aSupprimer = [];
  const conserves = [];
  for (const { id, venduLe } of articles) {
    if (!ID.test(id)) throw new Error(`Identifiant d'article invalide: ${id}`);
    if (!venduLe) { conserves.push({ id, raison: "non vendu" }); continue; }
    if (rares.has(id)) { conserves.push({ id, raison: "article rare, originaux conservés" }); continue; }
    if (!estEchu(venduLe, maintenant, jours)) { conserves.push({ id, raison: "rétention en cours" }); continue; }
    const dossier = path.join(racine, id);
    const entrees = await lire(dossier, { withFileTypes: true });
    if (!entrees) { conserves.push({ id, raison: "dossier de photos absent" }); continue; }
    const originaux = entrees.filter((e) => e.isFile() && EXT.has(path.extname(e.name).toLowerCase())).map((e) => e.name);
    const reduitesListe = (await lire(path.join(dossier, "web"))) ?? [];
    const reduites = new Set(reduitesListe.map((n) => n.toLowerCase()));
    const manquantes = originaux.filter((n) => !reduites.has(path.basename(n, path.extname(n)).toLowerCase() + ".webp"));
    if (manquantes.length) { conserves.push({ id, raison: `version réduite manquante: ${manquantes.join(", ")}` }); continue; }
    aSupprimer.push(...originaux.map((n) => path.join(dossier, n)));
  }
  return { aSupprimer, conserves };
}

/** Supprime les fichiers du plan. Retourne le nombre de fichiers supprimés. */
export async function appliquerNettoyage(plan) {
  for (const f of plan.aSupprimer) await rm(f);
  return plan.aSupprimer.length;
}
