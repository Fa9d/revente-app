import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
import path from "node:path";

const EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

/** Réduit une photo (grand côté max, WebP). Applique l'orientation EXIF puis retire les métadonnées (dont le GPS). */
export async function reduirePhoto(entree, sortie, { cote = 1600, qualite = 80 } = {}) {
  return sharp(entree).rotate()
    .resize({ width: cote, height: cote, fit: "inside", withoutEnlargement: true })
    .webp({ quality: qualite })
    .toFile(sortie);
}

/** Réduit toutes les photos d'un dossier. Les fichiers non pris en charge sont listés, pas supprimés. */
export async function reduireDossier(dossierEntree, dossierSortie, opts = {}) {
  await mkdir(dossierSortie, { recursive: true });
  const reduites = [];
  const ignorees = [];
  for (const e of await readdir(dossierEntree, { withFileTypes: true })) {
    if (!e.isFile()) continue;
    const ext = path.extname(e.name).toLowerCase();
    if (!EXT.has(ext)) { ignorees.push(e.name); continue; }
    const nom = path.basename(e.name, path.extname(e.name)) + ".webp";
    const info = await reduirePhoto(path.join(dossierEntree, e.name), path.join(dossierSortie, nom), opts);
    reduites.push({ fichier: nom, largeur: info.width, hauteur: info.height, octets: info.size });
  }
  return { reduites, ignorees };
}
