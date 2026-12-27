// Tous les montants sont des entiers en cents (CAD). Les taux sont des nombres (0.05 = 5 %).
export const toCents = (dollars) => Math.round(dollars * 100);
export const toDollars = (cents) => cents / 100;
export const mulRate = (cents, rate) => Math.round(cents * rate);
export const sum = (...xs) => xs.reduce((a, b) => a + b, 0);
export const ceilSafe = (x) => Math.ceil(x - 1e-9);
export const floorSafe = (x) => Math.floor(x + 1e-9);
export const fmt = (cents) => (cents / 100).toFixed(2).replace(".", ",") + " $";
