export function quantile(sorted, q) {
  if (sorted.length === 0) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
const asc = (a, b) => a - b;
export const median = (v) => quantile([...v].sort(asc), 0.5);

/** Ã‰carte les valeurs aberrantes (Ã©cart Ã  la mÃ©diane > k x MAD robuste). Conserve tout si MAD = 0. */
export function filtrerAberrants(values, k = 3) {
  if (values.length < 4) return [...values];
  const m = median(values);
  const mad = median(values.map((x) => Math.abs(x - m)));
  if (mad === 0) return [...values];
  return values.filter((x) => Math.abs(x - m) <= k * 1.4826 * mad);
}

/**
 * RÃ©sumÃ© robuste de prix vendus. La confiance croÃ®t avec le nombre de ventes et diminue avec la dispersion:
 * confiance = (1 - exp(-n/5)) / (1 + (p75 - p25) / (2 x p50)).
 * Moins de 3 ventes: anecdotique. Le plafond observÃ© est sÃ©parÃ© de la valeur centrale.
 */
export function summarize(values) {
  const x = [...values].sort(asc);
  const n = x.length;
  if (n === 0) return { n: 0, p25: null, p50: null, p75: null, min: null, max: null, plafondObserve: null, confiance: 0, anecdotique: true };
  const p25 = quantile(x, 0.25), p50 = quantile(x, 0.5), p75 = quantile(x, 0.75);
  const dispersion = p50 > 0 ? (p75 - p25) / (2 * p50) : 1;
  const confiance = (1 - Math.exp(-n / 5)) / (1 + dispersion);
  return { n, p25, p50, p75, min: x[0], max: x[n - 1], plafondObserve: x[n - 1],
    confiance: Math.round(confiance * 1000) / 1000, anecdotique: n < 3 };
}
