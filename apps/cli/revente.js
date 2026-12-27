// Ligne de commande: traduit des commandes en Ã©vÃ©nements et lit l'Ã©tat depuis le journal.
import { toCents, fmt } from "../../core/domain/money.js";
import { makeEvent, projectArticles, orphelins } from "../../core/domain/events.js";
import { allocateByWeight, coutComplet, netRecu, margeReelle, tauxHoraire, indiceEffort, prixPlancher } from "../../core/domain/calc.js";
import { genererListeRetrait } from "../../packs/procedures/retrait.js";

export const AIDE = `Commandes (montants en dollars, ex. 6,50):
  article   [--id A-0001] --niche N --description D
  achat     --article ID --prix P [--taxes T] [--tournee ID]
  effort    --article ID --phase PHASE --minutes M
  publier   --article ID --plateforme facebook|kijiji|lespac|ebay [--lien URL]
  vendre    --article ID --plateforme PF --prix P
  retirer   --article ID --plateforme PF
  depense   --tournee ID --libelle TEXTE --montant M
  etat      [--article ID]
  retraits
  marge     --article ID [--frais-pct 0.1] [--frais-fixes F] [--livraison L] [--repartition egale|prix]
  plancher  --cout C [--marge-min 0.30] [--frais-pct 0.1] [--frais-fixes F] [--livraison L]`;

export function lireArgs(argv) {
  const [cmd, ...reste] = argv;
  const opts = {};
  for (let i = 0; i < reste.length; i += 2) {
    const k = reste[i];
    if (!k.startsWith("--")) throw new Error(`Argument inattendu: ${k}`);
    const v = reste[i + 1];
    if (v === undefined || v.startsWith("--")) throw new Error(`Valeur manquante pour ${k}`);
    opts[k.slice(2)] = v;
  }
  return { cmd, opts };
}

const dollars = (s, nom) => {
  const t = String(s).trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) throw new Error(`--${nom}: montant invalide (Â« ${s} Â»), exemple: 6,50`);
  return toCents(Number(t));
};
const taux = (s, nom) => {
  const n = Number(String(s).replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n >= 1) throw new Error(`--${nom}: taux invalide (Â« ${s} Â»), entre 0 et 1, exemple: 0.1`);
  return n;
};
const entier = (s, nom) => {
  const n = Number(s);
  if (!Number.isInteger(n) || n < 0) throw new Error(`--${nom}: entier >= 0 attendu (Â« ${s} Â»)`);
  return n;
};

export function executer(argv, { journal, out = console.log }) {
  const { cmd, opts: o } = lireArgs(argv);
  const etat = () => projectArticles(journal.tous());
  const requis = (k) => { if (!o[k]) throw new Error(`Option manquante: --${k}`); return o[k]; };
  const article = () => {
    const id = requis("article");
    const a = etat().articles.get(id);
    if (!a) throw new Error(`Article inconnu: ${id}`);
    return a;
  };
  const plateforme = () => requis("plateforme").toLowerCase();
  const ajouter = (type, payload) => journal.append(makeEvent(type, payload));
  const afficherRetraits = (a) => {
    for (const t of genererListeRetrait(a)) out(`  ${t.plateforme ? `[${t.plateforme}]` : "[gÃ©nÃ©ral]"} ${t.etape}${/^https?:/.test(t.lien ?? "") ? ` (${t.lien})` : ""}`);
  };

  switch (cmd) {
    case undefined: case "aide": out(AIDE); break;

    case "article": {
      const st = etat();
      const id = o.id ?? `A-${String(st.articles.size + 1).padStart(4, "0")}`;
      if (st.articles.has(id)) throw new Error(`Article dÃ©jÃ  existant: ${id}`);
      ajouter("article_cree", { articleId: id, niche: requis("niche"), description: requis("description") });
      out(`Article ${id} crÃ©Ã©.`);
      break;
    }
    case "achat": {
      const a = article();
      if (a.achat) throw new Error(`Achat dÃ©jÃ  enregistrÃ© pour ${a.id}`);
      const p = { articleId: a.id, prixCents: dollars(requis("prix"), "prix"), taxesCents: o.taxes ? dollars(o.taxes, "taxes") : 0 };
      if (o.tournee) p.tourneeId = o.tournee;
      ajouter("achat_enregistre", p);
      out(`Achat de ${a.id}: ${fmt(p.prixCents)} (taxes ${fmt(p.taxesCents)}).`);
      break;
    }
    case "effort": {
      const a = article();
      const m = entier(requis("minutes"), "minutes");
      ajouter("effort_enregistre", { articleId: a.id, phase: requis("phase"), minutes: m });
      out(`Effort notÃ© pour ${a.id}: ${m} min (${o.phase}).`);
      break;
    }
    case "publier": {
      const a = article(); const pf = plateforme();
      if (a.vente) throw new Error(`${a.id} est dÃ©jÃ  vendu: ne le publiez plus.`);
      if (a.annoncesActives.includes(pf)) throw new Error(`${a.id} a dÃ©jÃ  une annonce active sur ${pf}.`);
      ajouter("annonce_publiee", { articleId: a.id, plateforme: pf, lien: o.lien ?? "(manuel)" });
      out(`Annonce ${pf} enregistrÃ©e pour ${a.id}.`);
      break;
    }
    case "vendre": {
      const a = article(); const pf = plateforme();
      if (a.vente) throw new Error(`${a.id} est dÃ©jÃ  vendu.`);
      if (!a.achat) throw new Error(`Enregistrez d'abord l'achat de ${a.id}.`);
      const prix = dollars(requis("prix"), "prix");
      ajouter("vente_confirmee", { articleId: a.id, plateforme: pf, prixCents: prix });
      const apres = etat().articles.get(a.id);
      out(`Vente de ${a.id} sur ${pf}: ${fmt(prix)}. Statut: ${apres.statut}.`);
      if (apres.statut === "vendu_a_retirer") { out("Ã€ retirer maintenant:"); afficherRetraits(apres); }
      break;
    }
    case "retirer": {
      const a = article(); const pf = plateforme();
      if (!a.annoncesActives.includes(pf)) throw new Error(`${a.id} n'a pas d'annonce active sur ${pf}.`);
      ajouter("annonce_retiree", { articleId: a.id, plateforme: pf });
      const apres = etat().articles.get(a.id);
      out(`Annonce ${pf} retirÃ©e. Statut de ${a.id}: ${apres.statut}.`);
      if (apres.annoncesActives.length) out(`Encore actives: ${apres.annoncesActives.join(", ")}.`);
      break;
    }
    case "depense": {
      const m = dollars(requis("montant"), "montant");
      ajouter("depense_tournee", { tourneeId: requis("tournee"), libelle: requis("libelle"), montantCents: m });
      out(`DÃ©pense de tournÃ©e ${o.tournee}: ${fmt(m)} (${o.libelle}).`);
      break;
    }
    case "etat": {
      const st = etat();
      const liste = o.article ? [article()] : [...st.articles.values()];
      if (!liste.length) out("Aucun article.");
      for (const a of liste) {
        out(`${a.id}  ${a.statut}  ${a.niche ?? "?"}  Â« ${a.description ?? ""} Â»  achat ${a.achat ? fmt(a.achat.prixCents) : "â€”"}  effort ${a.effortTotal} min  annonces actives: ${a.annoncesActives.join(", ") || "aucune"}`);
      }
      for (const an of st.anomalies) out(`Anomalie: ${an.type} sur ${an.articleId} (${an.plateforme}).`);
      break;
    }
    case "retraits": {
      const st = etat();
      const liste = orphelins(st);
      if (!liste.length) out("Aucun retrait en attente.");
      for (const x of liste) { out(`${x.articleId}: Ã  retirer sur ${x.plateformes.join(", ")}`); afficherRetraits(st.articles.get(x.articleId)); }
      break;
    }
    case "marge": {
      const st = etat(); const a = article();
      if (!a.vente) throw new Error(`${a.id} n'est pas vendu.`);
      const fraisPct = o["frais-pct"] ? taux(o["frais-pct"], "frais-pct") : 0;
      const fraisFixes = o["frais-fixes"] ? dollars(o["frais-fixes"], "frais-fixes") : 0;
      const livraison = o.livraison ? dollars(o.livraison, "livraison") : 0;
      let partTournee = 0;
      const tid = a.achat.tourneeId;
      if (tid) {
        const total = journal.tous().filter((e) => e.type === "depense_tournee" && e.payload.tourneeId === tid)
          .reduce((s, e) => s + e.payload.montantCents, 0);
        const membres = [...st.articles.values()].filter((x) => x.achat?.tourneeId === tid);
        const poids = (x) => (o.repartition === "prix" ? x.achat.prixCents : 1);
        partTournee = allocateByWeight(total, membres.map((x) => ({ id: x.id, weight: poids(x) })))[a.id] ?? 0;
      }
      const cout = coutComplet({ achat: a.achat.prixCents, taxes: a.achat.taxesCents, partTournee });
      const net = netRecu({ prix: a.vente.prixCents, fraisPct, fraisFixes, livraison });
      const marge = margeReelle({ net, cout });
      const th = tauxHoraire(marge, a.effortTotal);
      const ie = indiceEffort(a.effort, marge);
      out(`${a.id} vendu ${fmt(a.vente.prixCents)} sur ${a.vente.plateforme}`);
      out(`  CoÃ»t complet: ${fmt(cout)} (dont part de tournÃ©e ${fmt(partTournee)})`);
      out(`  Net reÃ§u: ${fmt(net)}   Marge: ${fmt(marge)}`);
      out(`  Effort: ${a.effortTotal} min   Taux horaire: ${th === null ? "inconnu (aucun effort notÃ©)" : fmt(th) + " / h"}`);
      if (ie.minutesParDollar !== null && a.effortTotal > 0) out(`  Indice d'effort: ${ie.minutesParDollar.toFixed(1)} min par dollar de marge`);
      break;
    }
    case "plancher": {
      const cout = dollars(requis("cout"), "cout");
      const margeMinPct = o["marge-min"] ? Number(String(o["marge-min"]).replace(",", ".")) : 0.30;
      if (!Number.isFinite(margeMinPct) || margeMinPct < 0) throw new Error("--marge-min: nombre >= 0 attendu, exemple: 0.30");
      const p = prixPlancher({ cout, margeMinPct,
        fraisPct: o["frais-pct"] ? taux(o["frais-pct"], "frais-pct") : 0,
        fraisFixes: o["frais-fixes"] ? dollars(o["frais-fixes"], "frais-fixes") : 0,
        livraison: o.livraison ? dollars(o.livraison, "livraison") : 0 });
      out(`Prix plancher: ${fmt(p)}`);
      break;
    }
    default: throw new Error(`Commande inconnue: ${cmd}\n${AIDE}`);
  }
}