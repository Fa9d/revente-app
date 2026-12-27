// Analyse de photos avec un modèle de vision local (Ollama). Rien n'est envoyé hors de votre ordinateur.
import { readFileSync } from "node:fs";

export const URL_OLLAMA = "http://127.0.0.1:11434";
export const MODELE_DEFAUT = "qwen2.5vl:7b";
export const MODELES_VISION = /(vl|vision|llava|gemma3|gemma4|minicpm-v|moondream|granite3.2-vision)/i;

export const PROMPT_FICHE = `Tu analyses des photos d'un vêtement ou d'un objet d'occasion pour préparer une annonce de revente.
Réponds UNIQUEMENT par un objet JSON avec exactement ces champs:
{"type": string (ex. "cardigan", "veste de cuir"), "genre": "femme"|"homme"|"enfant"|"unisexe"|"inconnu",
"marque": string|null, "couleur": string|null, "matiere": string|null, "taille": string|null,
"etat": "neuf"|"comme_neuf"|"tres_bon"|"bon"|"acceptable"|null, "defauts": [string],
"mesures": object|null, "epoque": string|null,
"etiquettes_visibles": [string] (texte exact lu sur les étiquettes: marque, taille, composition, pays),
"mots_cles": [string], "confiance": nombre entre 0 et 1, "notes": string|null}
Règles: n'invente rien. Si une information n'est pas lisible sur une photo, mets null. Ne donne une marque ou une matière que si elle est écrite sur une étiquette visible ou clairement imprimée. Ne conclus jamais qu'un article est authentique. Signale les taches, trous, usures et odeurs possibles dans "defauts".`;

export async function listerModeles({ url = URL_OLLAMA, fetchImpl = fetch, delaiMs = 2000 } = {}) {
  const ctl = new AbortController();
  const minuteur = setTimeout(() => ctl.abort(), delaiMs);
  try {
    const r = await fetchImpl(`${url}/api/tags`, { signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    return (j.models ?? []).map((m) => m.name);
  } finally { clearTimeout(minuteur); }
}

export function extraireJson(contenu) {
  const t = String(contenu).trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch { /* essai suivant */ }
  const i = t.indexOf("{"), j = t.lastIndexOf("}");
  if (i >= 0 && j > i) { try { return JSON.parse(t.slice(i, j + 1)); } catch { /* échec */ } }
  throw new Error("Le modèle n'a pas renvoyé de JSON exploitable.");
}

export async function analyserPhotos(fichiers, { modele = MODELE_DEFAUT, url = URL_OLLAMA, fetchImpl = fetch, lire = readFileSync, delaiMs = 180000 } = {}) {
  if (!fichiers.length) throw new Error("Aucune photo à analyser.");
  const images = fichiers.map((f) => Buffer.from(lire(f)).toString("base64")); // base64 brut, sans préfixe data:
  const ctl = new AbortController();
  const minuteur = setTimeout(() => ctl.abort(), delaiMs);
  let r;
  try {
    r = await fetchImpl(`${url}/api/chat`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ model: modele, stream: false, format: "json", options: { temperature: 0.1 },
        messages: [{ role: "user", content: PROMPT_FICHE, images }] }),
    });
  } catch (e) {
    if (e.name === "AbortError") throw new Error(`Délai dépassé (${Math.round(delaiMs / 1000)} s): modèle trop lent ou trop grand pour votre carte.`);
    throw new Error(`Ollama injoignable sur ${url}. Installez-le et lancez-le (ollama serve), puis: ollama pull ${modele}`);
  } finally { clearTimeout(minuteur); }
  if (!r.ok) {
    const corps = await r.text().catch(() => "");
    throw new Error(`Ollama a répondu ${r.status}${corps ? `: ${corps.slice(0, 200)}` : ""}. Le modèle est-il installé? ollama pull ${modele}`);
  }
  const j = await r.json();
  return extraireJson(j?.message?.content ?? "");
}
