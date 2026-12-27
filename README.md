# Revente App â€” v0.2 (noyau + journal SQLite + ligne de commande)

Noyau testÃ© d'une application d'achat-revente d'objets d'occasion (MontrÃ©al d'abord).
Noyau sans dÃ©pendance (Node 20 ou plus). Seul l'adaptateur SQLite utilise `better-sqlite3` (`npm install`). Lancer les tests: `npm test` (ou `node --test tests/`).

## Structure

```
core/            Domaine pur: calculs, statistiques, paramÃ¨tres, Ã©vÃ©nements, ports (aucune dÃ©pendance extÃ©rieure)
  domain/        money, calc, stats, params, events, ids
  ports/         contrats que les modules doivent respecter
packs/           Modules interchangeables
  geo/           ParamÃ¨tres versionnÃ©s (noyau, pays, province, ville, niche, plateforme)
  platforms/     Exporteurs: Facebook (CSV), Kijiji (fiche de saisie)
  procedures/    ProcÃ©dure de retrait stockÃ©e comme donnÃ©e
adapters/        Adaptateurs: sqlite/journal.js (journal en ajout seulement)
apps/cli/        Ligne de commande: `npm run revente -- aide`
db/schema.sql    SchÃ©ma de dÃ©part (SQLite; adapter pour PostgreSQL)
tests/           Tests (journal SQLite et ligne de commande inclus), dont un qui interdit au noyau de dÃ©pendre des packs
```

## RÃ¨gles d'architecture

1. Le noyau n'importe jamais `packs/`, `apps/` ni un module externe (vÃ©rifiÃ© par un test).
2. Tous les montants sont des entiers en cents. Les taux sont des nombres (0.05 = 5 %).
3. Toute action est un Ã©vÃ©nement immuable; les corrections sont de nouveaux Ã©vÃ©nements.
4. Une rÃ¨gle qui change = une nouvelle ligne de paramÃ¨tre avec version et date d'effet, jamais une modification.
5. Un article n'est Â« fermÃ© Â» que lorsque toutes ses annonces sont retirÃ©es.

## Ce qui est volontairement absent

Interface mobile, tables de projection SQL (seul le journal est Ã©crit), lieux dans le journal SQLite, stockage des photos, collecteurs de donnÃ©es, Ã©valuation par attributs, paiements, consignation.
Ils s'ajoutent aprÃ¨s le pilote, par les ports.

## Ã€ faire avant le premier import Facebook

Aligner les en-tÃªtes de `packs/platforms/facebook.js` sur le modÃ¨le officiel tÃ©lÃ©chargÃ© depuis Facebook.

## Prochaines Ã©tapes

1. Tables de projection SQL et import des paramÃ¨tres; PostgreSQL derriÃ¨re le mÃªme port.
2. Application mobile hors ligne (PWA) qui Ã©crit des Ã©vÃ©nements.
3. Migration en TypeScript (les fichiers sont dÃ©jÃ  en modules ES avec JSDoc).
4. Pilote chronomÃ©trÃ©, puis recalibrage des paramÃ¨tres.