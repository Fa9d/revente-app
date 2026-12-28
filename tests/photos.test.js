import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { reduirePhoto, reduireDossier } from "../packs/photos/reduire.js";

const image = (l, h) => sharp({ create: { width: l, height: h, channels: 3, background: "#808080" } }).png().toBuffer();

test("une photo horizontale est réduite à 1600 px en gardant les proportions", async () => {
  const d = await mkdtemp(path.join(tmpdir(), "ph-"));
  await writeFile(path.join(d, "a.png"), await image(3000, 2000));
  const info = await reduirePhoto(path.join(d, "a.png"), path.join(d, "a.webp"));
  assert.equal(info.width, 1600);
  assert.equal(info.height, 1067);
});

test("une photo verticale est limitée sur la hauteur", async () => {
  const d = await mkdtemp(path.join(tmpdir(), "ph-"));
  await writeFile(path.join(d, "v.png"), await image(2000, 3000));
  const info = await reduirePhoto(path.join(d, "v.png"), path.join(d, "v.webp"));
  assert.equal(info.height, 1600);
  assert.equal(info.width, 1067);
});

test("une petite photo n'est jamais agrandie", async () => {
  const d = await mkdtemp(path.join(tmpdir(), "ph-"));
  await writeFile(path.join(d, "p.png"), await image(800, 600));
  const info = await reduirePhoto(path.join(d, "p.png"), path.join(d, "p.webp"));
  assert.equal(info.width, 800);
  assert.equal(info.height, 600);
});

test("un dossier: images réduites, autres fichiers ignorés mais conservés", async () => {
  const d = await mkdtemp(path.join(tmpdir(), "ph-"));
  await writeFile(path.join(d, "1.png"), await image(2400, 1800));
  await writeFile(path.join(d, "notes.txt"), "x");
  const r = await reduireDossier(d, path.join(d, "web"));
  assert.equal(r.reduites.length, 1);
  assert.equal(r.reduites[0].fichier, "1.webp");
  assert.deepEqual(r.ignorees, ["notes.txt"]);
});
