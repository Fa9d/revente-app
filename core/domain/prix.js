// Prix d'annonce suggéré: plancher de rentabilité + marge de négociation, puis arrondi psychologique.
// Hypothèses (sources de revendeurs, pas des études): 15 % de marge si des offres sont attendues (Poshmark, Depop, eBay), 10 % en local.
export const MARGES_DEFAUT = { local: 0.10, etiquette_acheteur: 0.15, vendeur_expedie: 0.15 };
export const margeDefaut = (spec) => MARGES_DEFAUT[spec.mode] ?? 0.15;

/** Prix d'annonce tel qu'une offre à (1 - marge) de ce prix couvre encore le plancher. Montants en cents. */
export function prixAnnonce(plancherCents, margePct) {
  if (!Number.isFinite(margePct) || margePct < 0 || margePct >= 0.5) throw new RangeError("La marge de négociation doit être entre 0 et 0,5.");
  const brut = Math.ceil(plancherCents / (1 - margePct) - 1e-9);
  if (brut < 10000) return Math.floor(brut / 100) * 100 + 99; // sous 100 $: terminaison .99 (effet faible mais documenté)
  return Math.ceil(brut / 100) * 100; // dès 100 $: dollar entier
}