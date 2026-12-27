// Identifiant UUID v7 (ordonnÃ© dans le temps), gÃ©nÃ©rÃ© cÃ´tÃ© appareil pour fonctionner hors ligne.
export function uuidv7(now = Date.now()) {
  const hex = now.toString(16).padStart(12, "0");
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  const r = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const variant = ((parseInt(r.slice(3, 4), 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-7${r.slice(0, 3)}-${variant}${r.slice(4, 7)}-${r.slice(7, 19)}`;
}
