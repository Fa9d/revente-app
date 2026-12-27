// Traduction fr -> en des valeurs courantes d'une fiche. Un terme inconnu reste tel quel et est signalé.
const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const COULEURS = {
  noir: "black", blanc: "white", gris: "gray", bleu: "blue", rouge: "red", vert: "green", jaune: "yellow", orange: "orange",
  rose: "pink", violet: "purple", mauve: "purple", brun: "brown", marron: "brown", beige: "beige", creme: "cream", kaki: "khaki",
  bourgogne: "burgundy", marine: "navy", turquoise: "turquoise", argent: "silver", or: "gold", olive: "olive", multicolore: "multicolor",
  fonce: "dark", clair: "light", pale: "light", "gris chine": "heather gray", "bleu marine": "navy", "vert olive": "olive green",
  "rose pale": "light pink", "gris fonce": "dark gray", "gris clair": "light gray",
};
const MATIERES = {
  coton: "cotton", polyester: "polyester", laine: "wool", lin: "linen", soie: "silk", cuir: "leather", similicuir: "faux leather",
  denim: "denim", jean: "denim", velours: "velvet", "velours cotele": "corduroy", nylon: "nylon", acrylique: "acrylic", viscose: "viscose",
  rayonne: "rayon", spandex: "spandex", elasthanne: "spandex", cachemire: "cashmere", polaire: "fleece", molleton: "fleece",
  flanelle: "flannel", tricot: "knit", satin: "satin", daim: "suede", melange: "blend", "laine merinos": "merino wool",
};
const MESURES = {
  poitrine: "chest", epaules: "shoulders", longueur: "length", manches: "sleeves", "longueur manches": "sleeve length", taille: "waist",
  "tour de taille": "waist", "tour de poitrine": "chest", hanches: "hips", entrejambe: "inseam", largeur: "width", hauteur: "height",
  cuisse: "thigh", "largeur epaules": "shoulder width",
};
const POST_ADJ = new Set(["fonce", "clair", "pale"]);
const NOMBRE = /^[\d.,]+\s*%?$/;

function traduire(valeur, table, langue, { reordonner = false } = {}) {
  if (valeur == null || valeur === "" || langue !== "en") return { texte: valeur, inconnus: [] };
  const inconnus = [];
  const parts = String(valeur).split(/(\s*,\s*|\s*\/\s*|\s+et\s+)/);
  const texte = parts.map((p, i) => {
    if (i % 2) return /et/.test(p) ? " and " : p.includes(",") ? ", " : "/";
    const n = norm(p);
    if (!n) return p;
    if (table[n]) return table[n];
    const orig = p.trim().split(/\s+/); const mots = n.split(/\s+/);
    let out = mots.map((w, j) => {
      if (NOMBRE.test(w) || table[w]) return NOMBRE.test(w) ? orig[j] : table[w];
      inconnus.push(orig[j]); return orig[j];
    });
    if (reordonner && out.length > 1 && POST_ADJ.has(mots[mots.length - 1])) out = [out.pop(), ...out];
    return out.join(" ");
  }).join("");
  return { texte, inconnus };
}

export const traduireCouleur = (v, langue) => traduire(v, COULEURS, langue, { reordonner: true });
export const traduireMatiere = (v, langue) => traduire(v, MATIERES, langue);
export function traduireMesure(cle, langue) {
  const base = String(cle).replace(/_/g, " ");
  return langue === "en" ? traduire(base, MESURES, langue) : { texte: base, inconnus: [] };
}

/** Avertissements à afficher quand l'annonce est générée en anglais. */
export function avertissementsTraduction(fiche, langue) {
  if (langue !== "en") return [];
  const inconnus = [
    ...traduireCouleur(fiche.couleur, langue).inconnus, ...traduireMatiere(fiche.matiere, langue).inconnus,
    ...Object.keys(fiche.mesures ?? {}).flatMap((k) => traduireMesure(k, langue).inconnus),
  ];
  const av = [];
  if (inconnus.length) av.push(`Termes non traduits (laissés en français): ${[...new Set(inconnus)].join(", ")}.`);
  if (fiche.defauts?.length) av.push("Défauts non traduits: rédigez-les en anglais.");
  return av;
}