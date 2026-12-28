// Commandes de vente: barèmes, catalogue, photos, fiche produit, annonces et diagnostic.
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fmt, toCents } from "../../core/domain/money.js";
import { makeEvent, projectArticles } from "../../core/domain/events.js";
import { estimationsDuJournal, ventesReelles, scorerModeles, consensus } from "../../core/domain/estimations.js";
const pct = (x, signe = false) => `${signe && x > 0 ? "+" : ""}${Math.round(x * 100)} %`;
import { netPlateforme, prixMinimal } from "../../core/domain/frais.js";
import { prixAnnonce, margeDefaut } from "../../core/domain/prix.js";
import { chercher, plafonds, verdictAchat } from "../../core/domain/catalogue.js";
import { validerFiche } from "../../core/domain/fiche.js";
import { PLATEFORMES_FRAIS } from "../../packs/platforms/frais.js";
import { MARQUES, TAUX_CHANGE } from "../../packs/catalogue/marques.js";
import { genererAnnonce, exportsArticle, LIMITES } from "../../packs/platforms/annonces.js";
import { POINTS } from "../../packs/verification/points.js";
import { analyserPhotos, listerModeles, MODELE_DEFAUT, MODELES_VISION, URL_OLLAMA } from "../../adapters/vision/ollama.js";
import { lireArgs } from "./revente.js";
import { classerModele, classerTous } from "../../core/domain/rarete-journal.js";

export const AIDE_VENTE = `Commandes de vente (montants en dollars, ex. "6,50"; toujours entre guillemets dans PowerShell):
  diagnostic                                    ce qui fonctionne sur cet ordinateur
  plateformes                                   barèmes de frais
  frais --prix P [--plateforme PF] [--expedition E] [--cout-expedition C] [--aleas 0.05]
  prix  (--cout C | --article ID) [--roi 1] [--aleas 0.05] [--expedition E] [--cout-expedition C] [--marge 0.15]
  estimer --article ID --modele M --prix P [--bas B --haut H]   noter l'estimation d'un modèle
  valeur --article ID                           estimations, médiane et divergence
  bilan                                         classement des modèles contre les ventes réelles
  marque --nom TEXTE [--prix-demande P]         repères, plafonds d'achat et risque
  catalogue [--categorie C] [--risque R]
  photos --article ID --dossier CHEMIN          copie les photos dans photos/ID
  analyser --article ID [--fiche fichier.json] [--modele M] [--max-photos 4]
  prixvise --article ID --prix P
  annonces --article ID [--prix P] [--plateformes facebook,kijiji,ebay] [--langue fr|en] [--ville V]
  traiter --article ID --prix P [--fiche fichier.json]   analyse + annonces en une étape
  lot --dossier inbox [--niche N] [--analyse oui|non]    un article par sous-dossier de photos
  rarete [--marque M --type T]                  classe les modèles vendus: inconnu, exception, rare, courant
  verifications [--domaine D]                   points à régler et comment`;

const dollars = (s, nom) => {
  const t = String(s).trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) throw new Error(`--${nom}: montant invalide (« ${s} »), exemple: 6,50`);
  return toCents(Number(t));
};
const nombre = (s, nom, defaut) => {
  if (s === undefined) return defaut;
  const n = Number(String(s).replace(",", "."));
  if (!Number.isFinite(n) || n < 0) throw new Error(`--${nom}: nombre >= 0 attendu`);
  return n;
};
const EXT_OK = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const EXT_ATTENTION = new Set([".heic", ".heif", ".gif", ".bmp", ".tif", ".tiff"]);
const PLATEFORMES_DEFAUT = ["facebook", "kijiji", "ebay", "poshmark"];

export async function executerVente(argv, ctx = {}) {
  const { cmd, opts: o } = lireArgs(argv);
  const out = ctx.out ?? console.log;
  const journal = ctx.journal ?? null;
  const dossiers = { photos: "photos", exports: "exports", sauvegardes: "sauvegardes", ...(ctx.dossiers ?? {}) };
  const analyseur = ctx.analyseur ?? ((fichiers, opts) => analyserPhotos(fichiers, opts));
  const urlOllama = ctx.urlOllama ?? URL_OLLAMA;
  const requis = (k) => { if (!o[k]) throw new Error(`Option manquante: --${k}`); return o[k]; };
  const etat = () => { if (!journal) throw new Error("Journal indisponible (better-sqlite3 installé? essayez npm install)."); return projectArticles(journal.tous()); };
  const article = (id = requis("article")) => { const a = etat().articles.get(id); if (!a) throw new Error(`Article inconnu: ${id}`); return a; };
  const ajouter = (type, payload) => journal.append(makeEvent(type, payload));
  const lignesFrais = (prixCents, p) => Object.entries(PLATEFORMES_FRAIS)
    .filter(([id]) => !p.plateforme || id === p.plateforme)
    .map(([id, spec]) => ({ id, spec, r: netPlateforme(spec, { prixCents, ...p.params }) }));
  const paramsExp = () => ({
    expeditionFactureeCents: o.expedition ? dollars(o.expedition, "expedition") : 0,
    expeditionReelleCents: o["cout-expedition"] ? dollars(o["cout-expedition"], "cout-expedition") : 0,
    aleasPct: nombre(o.aleas, "aleas", 0.05) });
  const photosDe = (id) => join(dossiers.photos, id);

  function copierPhotos(id, source) {
    if (!existsSync(source)) throw new Error(`Dossier introuvable: ${source}`);
    const cible = photosDe(id); mkdirSync(cible, { recursive: true });
    const deja = existsSync(cible) ? readdirSync(cible).length : 0;
    const copies = [], ignores = [];
    let i = deja;
    for (const f of readdirSync(source).sort()) {
      const ext = extname(f).toLowerCase();
      if (!statSync(join(source, f)).isFile()) continue;
      if (EXT_OK.has(ext)) { i += 1; const nom = `${String(i).padStart(2, "0")}-${f.replace(/[^A-Za-z0-9._-]+/g, "_")}`; copyFileSync(join(source, f), join(cible, nom)); copies.push(nom); }
      else if (EXT_ATTENTION.has(ext)) ignores.push(f);
    }
    if (copies.length) ajouter("photos_ajoutees", { articleId: id, fichiers: copies });
    return { copies, ignores };
  }

  async function analyserArticle(a) {
    let brut;
    if (o.fiche) brut = JSON.parse(readFileSync(o.fiche, "utf8"));
    else {
      if (!a.photos.length) throw new Error(`Aucune photo pour ${a.id}: lancez d'abord photos --article ${a.id} --dossier CHEMIN`);
      const max = Math.max(1, Math.floor(nombre(o["max-photos"], "max-photos", 4)));
      const fichiers = a.photos.slice(0, max).map((f) => join(photosDe(a.id), f));
      brut = await analyseur(fichiers, { modele: o.modele ?? MODELE_DEFAUT, url: urlOllama });
    }
    const { fiche, erreurs, avertissements } = validerFiche(brut);
    if (!fiche) throw new Error(`Fiche invalide: ${erreurs.join(" ")}`);
    const trouves = chercher(MARQUES, [fiche.marque, fiche.type].filter(Boolean).join(" "));
    const risque = trouves.find((m) => m.risque === "Élevé");
    if (risque) avertissements.push(`Risque de contrefaçon élevé (${risque.nom}): authentifier avant de publier; ne jamais écrire « authentique » sans preuve.`);
    ajouter("fiche_enregistree", { articleId: a.id, fiche });
    return { fiche, avertissements };
  }

  function produireAnnonces(a, prixCents) {
    if (!a.fiche) throw new Error(`Aucune fiche pour ${a.id}: lancez analyser --article ${a.id}`);
    const liste = (o.plateformes ?? PLATEFORMES_DEFAUT.join(",")).split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    const annonces = liste.map((pf) => genererAnnonce(a.fiche, pf, { prixCents, langue: o.langue ?? "fr", ville: o.ville ?? "Montréal" }));
    const dossier = join(dossiers.exports, a.id); mkdirSync(dossier, { recursive: true });
    const fichiers = exportsArticle(a.id, annonces);
    for (const [nom, contenu] of Object.entries(fichiers)) writeFileSync(join(dossier, nom), contenu, "utf8");
    out(`Annonces de ${a.id} écrites dans ${dossier}:`);
    for (const an of annonces) {
      const spec = PLATEFORMES_FRAIS[an.plateforme];
      const net = spec && prixCents ? ` | net ${fmt(netPlateforme(spec, { prixCents, ...paramsExp() }).net)}` : "";
      out(`  [${an.plateforme}] « ${an.titre} »${prixCents ? ` ${fmt(prixCents)}` : ""}${net}`);
      for (const w of an.avertissements) out(`     ! ${w}`);
    }
    return annonces;
  }

  switch (cmd) {
    case undefined: case "aide": out(AIDE_VENTE); break;

    case "diagnostic": {
      const ok = (b) => (b ? "OK     " : "ABSENT ");
      out(`Node ${process.version}: ${ok(Number(process.version.slice(1).split(".")[0]) >= 20)}(20 ou plus requis)`);
      if (journal) { const ev = journal.tous(); out(`Journal: ${ok(true)}${ev.length} événement(s), ${projectArticles(ev).articles.size} article(s)`); }
      else out(`Journal: ${ok(false)}indisponible (better-sqlite3?)`);
      out(`Photos: ${ok(existsSync(dossiers.photos))}${dossiers.photos}`);
      out(`Annonces exportées: ${ok(existsSync(dossiers.exports))}${dossiers.exports}`);
      out(`Sauvegardes: ${ok(existsSync(dossiers.sauvegardes))}${dossiers.sauvegardes}`);
      try {
        const modeles = await (ctx.lister ?? (() => listerModeles({ url: urlOllama })))();
        const vision = modeles.filter((m) => MODELES_VISION.test(m));
        out(`Ollama: ${ok(true)}${modeles.length} modèle(s); vision: ${vision.join(", ") || "aucun (ollama pull gemma3:4b ou qwen2.5vl:7b)"}`);
      } catch { out(`Ollama: ${ok(false)}non lancé ou non installé (analyse locale impossible; l'analyse manuelle par fiche JSON reste possible)`); }
      out(`Barèmes: ${Object.keys(PLATEFORMES_FRAIS).length} plateformes; catalogue: ${MARQUES.length} lignes; limites d'annonce: ${Object.keys(LIMITES).length} plateformes`);
      break;
    }

    case "plateformes": {
      for (const [id, s] of Object.entries(PLATEFORMES_FRAIS))
        out(`${id.padEnd(9)} ${s.nom.padEnd(22)} ${s.mode.padEnd(19)} ${s.verifie ? "vérifié    " : "NON vérifié"}  ${s.note ?? ""}`);
      break;
    }

    case "frais": {
      const prix = dollars(requis("prix"), "prix");
      const p = { plateforme: o.plateforme?.toLowerCase(), params: paramsExp() };
      if (p.plateforme && !PLATEFORMES_FRAIS[p.plateforme]) throw new Error(`Plateforme inconnue: ${p.plateforme}`);
      for (const { id, spec, r } of lignesFrais(prix, p))
        out(`${id.padEnd(9)} frais ${fmt(r.total).padStart(9)}  net ${fmt(r.net).padStart(9)}  net après aléas ${fmt(r.netApresAleas).padStart(9)}  le client paie ${fmt(r.prixClient)}${spec.verifie ? "" : "  (barème non vérifié)"}`);
      break;
    }

    case "prix": {
      let cout;
      if (o.cout) cout = dollars(o.cout, "cout");
      else { const a = article(); if (!a.achat) throw new Error(`Aucun achat enregistré pour ${a.id}.`); cout = a.achat.prixCents + a.achat.taxesCents; }
      const roi = nombre(o.roi, "roi", 1);
      const params = paramsExp();
      out(`Prix de vente minimal pour un rendement de ${Math.round(roi * 100)} % sur un coût de ${fmt(cout)}:`);
      for (const [id, spec] of Object.entries(PLATEFORMES_FRAIS)) {
        const p = prixMinimal(spec, { coutCents: cout, roi, ...params });
        if (p === null) { out(`  ${id.padEnd(9)} introuvable`); continue; }
        const marge = o.marge === undefined ? margeDefaut(spec) : nombre(o.marge, "marge", 0.15);
        out(`  ${id.padEnd(9)} plancher ${fmt(p).padStart(9)}   annonce suggérée ${fmt(prixAnnonce(p, marge)).padStart(9)}  (négociation ${Math.round(marge * 100)} %)${spec.verifie ? "" : "  (barème non vérifié)"}`);
      }
      break;
    }

    case "marque": {
      const trouves = chercher(MARQUES, requis("nom"));
      if (!trouves.length) { out("Aucune correspondance dans le catalogue: chercher des ventes comparables avant d'acheter."); break; }
      for (const m of trouves.slice(0, 3)) {
        const pl = plafonds(m, TAUX_CHANGE);
        out(`${m.nom} (${m.categorie}) risque de contrefaçon: ${m.risque}`);
        if (pl) out(`  Repères: ${fmt(pl.refBasCents)} à ${fmt(pl.refHautCents)} CAD | plafond d'achat prudent ${fmt(pl.prudentCents)}, optimiste ${fmt(pl.optimisteCents)}`);
        else out("  Aucun prix de référence.");
        if (m.aReperer) out(`  À repérer: ${m.aReperer}`);
        if (m.donneesQc) out(`  Québec/Canada: ${m.donneesQc}`);
        if (m.risque === "Élevé") out("  ! Risque élevé: authentifier avant d'acheter ou de publier.");
      }
      if (o["prix-demande"]) { const v = verdictAchat(dollars(o["prix-demande"], "prix-demande"), plafonds(trouves[0], TAUX_CHANGE)); out(`Décision pour ${trouves[0].nom}: ${v.decision}. ${v.raison}`); }
      out(`Taux utilisés: 1 EUR = ${TAUX_CHANGE.eurCad} CAD, 1 USD = ${TAUX_CHANGE.usdCad} CAD (${TAUX_CHANGE.date}).`);
      break;
    }

    case "catalogue": {
      const l = MARQUES.filter((m) => (!o.categorie || m.categorie.toLowerCase() === o.categorie.toLowerCase()) && (!o.risque || m.risque.toLowerCase() === o.risque.toLowerCase()));
      for (const m of l) { const pl = plafonds(m, TAUX_CHANGE); out(`${m.nom.slice(0, 48).padEnd(48)} ${String(m.categorie).padEnd(18)} ${String(m.risque).padEnd(7)} ${pl ? `prudent ${fmt(pl.prudentCents)}` : "sans prix"}`); }
      out(`${l.length} ligne(s).`);
      break;
    }

    case "photos": {
      const a = article();
      const { copies, ignores } = copierPhotos(a.id, requis("dossier"));
      out(`${copies.length} photo(s) copiée(s) dans ${photosDe(a.id)}.`);
      for (const f of ignores) out(`  ! ${f}: format non pris en charge par l'analyse, convertissez en JPEG.`);
      if (!copies.length) out("  Aucune photo .jpg, .png ou .webp trouvée.");
      break;
    }

    case "analyser": {
      const a = article();
      const { fiche, avertissements } = await analyserArticle(a);
      out(`Fiche de ${a.id}: ${fiche.type}${fiche.marque ? `, ${fiche.marque}` : ""}${fiche.taille ? `, taille ${fiche.taille}` : ""}, état ${fiche.etat ?? "?"}, confiance ${fiche.confiance}.`);
      for (const w of avertissements) out(`  ! ${w}`);
      break;
    }

    case "prixvise": {
      const a = article(); const p = dollars(requis("prix"), "prix");
      ajouter("prix_vise", { articleId: a.id, prixCents: p });
      out(`Prix visé de ${a.id}: ${fmt(p)}.`);
      break;
    }

    case "estimer": {
      const a = article();
      const p = { articleId: a.id, modele: requis("modele").toLowerCase(), prixCents: dollars(requis("prix"), "prix") };
      if (o.bas) p.basCents = dollars(o.bas, "bas");
      if (o.haut) p.hautCents = dollars(o.haut, "haut");
      ajouter("estimation_enregistree", p);
      out(`Estimation de ${p.modele} pour ${a.id}: ${fmt(p.prixCents)}.`);
      break;
    }

    case "valeur": {
      const a = article();
      const est = estimationsDuJournal(journal.tous()).filter((e) => e.articleId === a.id);
      if (!est.length) { out(`Aucune estimation pour ${a.id}.`); break; }
      for (const e of est) out(`  ${e.modele.padEnd(10)} ${fmt(e.prixCents)}${e.basCents != null && e.hautCents != null ? ` (${fmt(e.basCents)} à ${fmt(e.hautCents)})` : ""}`);
      const c = consensus(est);
      out(`Médiane: ${fmt(c.medianeCents)}${c.aVerifier ? `  À VÉRIFIER: ${c.raison}` : ""}`);
      if (a.vente) out(`Vendu: ${fmt(a.vente.prixCents)} sur ${a.vente.plateforme}.`);
      break;
    }

    case "bilan": {
      const r = scorerModeles(estimationsDuJournal(journal.tous()), ventesReelles(journal.tous()));
      if (!r.length) { out("Aucune estimation comparée à une vente réelle pour l'instant."); break; }
      out("Modèle      ventes  erreur médiane    biais  dans la fourchette");
      for (const x of r) out(`${x.modele.padEnd(11)} ${String(x.n).padStart(6)}  ${pct(x.erreurAbsMediane).padStart(14)}  ${pct(x.biais, true).padStart(7)}  ${x.dansFourchette == null ? "n/d" : pct(x.dansFourchette)}`);
      break;
    }
    case "rarete": {
      const etatJ = etat();
      const opts = { now: new Date() };
      const aff = (m) => {
        out(`${m.cle.padEnd(30)} ${m.classe.padEnd(12)} ${String(m.n).padStart(3)} vente(s)${m.derniereVente ? `, dernière ${m.derniereVente}` : ""}${m.plateformes.length ? ` [${m.plateformes.join(", ")}]` : ""}`);
        for (const r of m.raisons) out(`     ${r}`);
        if (m.extremes.length) out(`     valeurs extrêmes conservées: ${m.extremes.map(fmt).join(", ")}`);
      };
      if (o.marque || o.type) {
        if (!o.marque || !o.type) throw new Error("Les options --marque et --type vont ensemble.");
        aff(classerModele(etatJ, o.marque, o.type, opts));
      } else {
        const { modeles, sansFiche } = classerTous(etatJ, opts);
        if (!modeles.length) out("Aucune vente avec fiche (marque + type) dans le journal.");
        for (const m of modeles) aff(m);
        if (sansFiche.length) out(`${sansFiche.length} article(s) vendu(s) sans fiche, non classés: ${sansFiche.join(", ")}`);
      }
      break;
    }

    case "annonces": {
      const a = article();
      const prix = o.prix ? dollars(o.prix, "prix") : a.prixVise;
      if (!prix) throw new Error("Prix manquant: --prix P ou prixvise --article ID --prix P");
      produireAnnonces(a, prix);
      break;
    }

    case "traiter": {
      let a = article();
      const prix = dollars(requis("prix"), "prix");
      if (!a.fiche || o.fiche) {
        const r = await analyserArticle(a);
        out(`Fiche créée: ${r.fiche.type}${r.fiche.marque ? `, ${r.fiche.marque}` : ""} (confiance ${r.fiche.confiance}).`);
        for (const w of r.avertissements) out(`  ! ${w}`);
        a = article();
      }
      ajouter("prix_vise", { articleId: a.id, prixCents: prix });
      a = article();
      const annonces = produireAnnonces(a, prix);
      out("Étapes manuelles restantes:");
      out("  1. Relire les avertissements (!) ci-dessus et corriger la fiche si nécessaire.");
      out(`  2. Publier chaque annonce à partir du dossier ${join(dossiers.exports, a.id)}.`);
      for (const an of annonces) out(`  3. Puis enregistrer: npm run revente -- publier --article ${a.id} --plateforme ${an.plateforme} --lien URL`);
      break;
    }

    case "lot": {
      const racine = requis("dossier");
      if (!existsSync(racine)) throw new Error(`Dossier introuvable: ${racine}`);
      const sous = readdirSync(racine).filter((f) => statSync(join(racine, f)).isDirectory()).sort();
      if (!sous.length) { out("Aucun sous-dossier: créez un dossier par article avec ses photos."); break; }
      for (const nom of sous) {
        const st = etat();
        const id = `A-${String(st.articles.size + 1).padStart(4, "0")}`;
        ajouter("article_cree", { articleId: id, niche: o.niche ?? "textile", description: nom });
        const { copies } = copierPhotos(id, join(racine, nom));
        out(`${id} « ${nom} »: ${copies.length} photo(s).`);
        if ((o.analyse ?? "oui") === "oui" && copies.length) {
          try {
            const { fiche, avertissements } = await analyserArticle({ id, photos: copies });
            out(`   fiche: ${fiche.type}${fiche.marque ? `, ${fiche.marque}` : ""} (confiance ${fiche.confiance})`);
            for (const w of avertissements) out(`   ! ${w}`);
          } catch (e) { out(`   analyse impossible: ${e.message}`); }
        }
      }
      out("Suite: fixez le prix puis lancez traiter ou annonces pour chaque article.");
      break;
    }

    case "verifications": {
      const l = POINTS.filter((p) => !o.domaine || p.domaine.toLowerCase().includes(o.domaine.toLowerCase()));
      for (const p of l) { out(`[${p.etat}] ${p.domaine}: ${p.point}`); out(`    Comment: ${p.comment} (${p.qui})`); }
      out(`${l.length} point(s).`);
      break;
    }

    default: throw new Error(`Commande inconnue: ${cmd}\n${AIDE_VENTE}`);
  }
}
