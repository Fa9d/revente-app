// Serveur local (127.0.0.1): consulter les articles, la fiche, les photos et les annonces prêtes à copier.
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { join, extname, resolve, sep } from "node:path";
import { fmt, toCents } from "../../core/domain/money.js";
import { projectArticles } from "../../core/domain/events.js";
import { netPlateforme, prixMinimal } from "../../core/domain/frais.js";
import { PLATEFORMES_FRAIS } from "../../packs/platforms/frais.js";
import { genererAnnonce, LIMITES } from "../../packs/platforms/annonces.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const PAGE = (titre, corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title><style>body{font-family:system-ui,sans-serif;margin:1.5rem auto;max-width:960px;padding:0 1rem;color:#222}
table{border-collapse:collapse;width:100%;margin:.5rem 0}td,th{border:1px solid #ccc;padding:.35rem .5rem;text-align:left;vertical-align:top}th{background:#eef}
textarea{width:100%;min-height:9rem}input[type=text]{width:100%}.avert{color:#a33}.photos img{height:110px;margin:0 6px 6px 0;border:1px solid #ccc}
button{margin:.25rem .25rem .25rem 0}.carte{border:1px solid #ccc;border-radius:6px;padding:.75rem;margin:.75rem 0}</style></head><body>
<p><a href="/">Accueil</a></p>${corps}
<script>function copier(id,btn){navigator.clipboard.writeText(document.getElementById(id).value).then(()=>{btn.textContent='Copié';setTimeout(()=>btn.textContent='Copier',1200)})}</script></body></html>`;

export function creerServeur({ ouvrirJournal, dossiers = {} }) {
  const photos = resolve(dossiers.photos ?? "photos");
  return createServer(async (req, res) => {
    const envoyer = (code, type, corps) => { res.writeHead(code, { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" }); res.end(corps); };
    const html = (code, titre, corps) => envoyer(code, "text/html; charset=utf-8", PAGE(titre, corps));
    let journal;
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      if (req.method !== "GET") return envoyer(405, "text/plain; charset=utf-8", "Méthode non permise");
      const chemin = decodeURIComponent(url.pathname);

      const m = chemin.match(/^\/photos\/([^/]+)\/([^/]+)$/);
      if (m) {
        const fichier = resolve(photos, m[1], m[2]);
        if (!fichier.startsWith(photos + sep) || !MIME[extname(fichier).toLowerCase()] || !existsSync(fichier)) return envoyer(404, "text/plain; charset=utf-8", "Introuvable");
        return envoyer(200, MIME[extname(fichier).toLowerCase()], readFileSync(fichier));
      }

      journal = await ouvrirJournal();
      const etat = projectArticles(journal.tous());

      if (chemin === "/api/articles") return envoyer(200, "application/json; charset=utf-8", JSON.stringify([...etat.articles.values()].map((a) => ({ id: a.id, statut: a.statut, description: a.description, fiche: !!a.fiche, photos: a.photos.length, prixVise: a.prixVise }))));

      if (chemin === "/") {
        const lignes = [...etat.articles.values()].map((a) => `<tr><td><a href="/article/${esc(a.id)}">${esc(a.id)}</a></td><td>${esc(a.statut)}</td><td>${esc(a.description)}</td><td>${a.photos.length}</td><td>${a.fiche ? "oui" : "non"}</td><td>${a.prixVise ? fmt(a.prixVise) : "—"}</td></tr>`).join("");
        return html(200, "Articles", `<h1>Articles</h1><table><tr><th>Réf.</th><th>Statut</th><th>Description</th><th>Photos</th><th>Fiche</th><th>Prix visé</th></tr>${lignes || "<tr><td colspan=6>Aucun article.</td></tr>"}</table>`);
      }

      const a1 = chemin.match(/^\/article\/([^/]+)$/);
      if (a1) {
        const a = etat.articles.get(a1[1]);
        if (!a) return html(404, "Introuvable", "<p>Article inconnu.</p>");
        const prixTxt = url.searchParams.get("prix");
        let prix = a.prixVise;
        if (prixTxt) { const t = prixTxt.replace(",", "."); if (!/^\d+(\.\d{1,2})?$/.test(t)) return html(400, "Prix invalide", "<p>Prix invalide.</p>"); prix = toCents(Number(t)); }
        const cout = a.achat ? a.achat.prixCents + a.achat.taxesCents : null;
        let corps = `<h1>${esc(a.id)}: ${esc(a.description)}</h1><p>Statut: ${esc(a.statut)} | Achat: ${a.achat ? fmt(a.achat.prixCents) : "—"} | Annonces actives: ${esc(a.annoncesActives.join(", ") || "aucune")}</p>`;
        corps += `<form method="get"><label>Prix de vente ($) <input type="text" name="prix" value="${prix ? esc((prix / 100).toFixed(2)) : ""}" style="width:8rem"></label> <button>Calculer</button></form>`;
        corps += `<div class="photos">${a.photos.map((f) => `<a href="/photos/${encodeURIComponent(a.id)}/${encodeURIComponent(f)}"><img src="/photos/${encodeURIComponent(a.id)}/${encodeURIComponent(f)}" alt="${esc(f)}"></a>`).join("") || "<p>Aucune photo.</p>"}</div>`;
        if (a.fiche) {
          const f = a.fiche;
          corps += `<h2>Fiche</h2><table>${[["Type", f.type], ["Genre", f.genre], ["Marque", f.marque ? `${f.marque}${f.marqueVerifiee ? "" : " (non lue sur une étiquette)"}` : null], ["Matière", f.matiere ? `${f.matiere}${f.matiereVerifiee ? "" : " (non confirmée)"}` : null], ["Couleur", f.couleur], ["Taille", f.taille], ["État", f.etat], ["Défauts", f.defauts.join("; ")], ["Étiquettes lues", f.etiquettes_visibles.join(" | ")], ["Confiance", f.confiance]].map(([k, v]) => `<tr><th>${k}</th><td>${esc(v ?? "—")}</td></tr>`).join("")}</table>`;
        } else corps += `<p class="avert">Aucune fiche: lancez <code>npm run vente -- analyser --article ${esc(a.id)}</code>.</p>`;
        if (prix) {
          corps += `<h2>Frais et net pour ${fmt(prix)}</h2><table><tr><th>Plateforme</th><th>Frais</th><th>Net</th><th>Net après aléas (5 %)</th><th>Prix minimal (ROI 100 %)</th></tr>`;
          for (const [id, spec] of Object.entries(PLATEFORMES_FRAIS)) {
            const r = netPlateforme(spec, { prixCents: prix, aleasPct: 0.05 });
            const pm = cout ? prixMinimal(spec, { coutCents: cout, roi: 1, aleasPct: 0.05 }) : null;
            corps += `<tr><td>${esc(spec.nom)}${spec.verifie ? "" : " (barème non vérifié)"}</td><td>${fmt(r.total)}</td><td>${fmt(r.net)}</td><td>${fmt(r.netApresAleas)}</td><td>${pm ? fmt(pm) : "—"}</td></tr>`;
          }
          corps += "</table>";
          if (a.fiche) {
            corps += "<h2>Annonces à copier</h2>";
            for (const pf of Object.keys(LIMITES)) {
              const an = genererAnnonce(a.fiche, pf, { prixCents: prix });
              corps += `<div class="carte"><h3>${esc(pf)}</h3><label>Titre</label><input type="text" id="t-${pf}" value="${esc(an.titre)}"><button onclick="copier('t-${pf}',this)">Copier</button>
<label>Description</label><textarea id="d-${pf}">${esc(an.description)}</textarea><button onclick="copier('d-${pf}',this)">Copier</button><span> Prix: ${fmt(prix)} | photos max ${an.photosMax}</span>
${an.avertissements.map((w) => `<p class="avert">! ${esc(w)}</p>`).join("")}</div>`;
            }
          }
        }
        return html(200, a.id, corps);
      }
      return html(404, "Introuvable", "<p>Page introuvable.</p>");
    } catch (e) {
      return html(500, "Erreur", `<p class="avert">Erreur: ${esc(e.message)}</p>`);
    } finally { journal?.close(); }
  });
}
