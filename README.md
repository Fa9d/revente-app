# Revente App — v0.2 (noyau + journal SQLite + ligne de commande)

Noyau testé d'une application d'achat-revente d'objets d'occasion (Montréal d'abord).
Noyau sans dépendance (Node 20 ou plus). Seul l'adaptateur SQLite utilise `better-sqlite3` (`npm install`). Lancer les tests: `npm test` (ou `node --test tests/`).

## Structure

```
core/            Domaine pur: calculs, statistiques, paramètres, événements, ports (aucune dépendance extérieure)
  domain/        money, calc, stats, params, events, ids
  ports/         contrats que les modules doivent respecter
packs/           Modules interchangeables
  geo/           Paramètres versionnés (noyau, pays, province, ville, niche, plateforme)
  platforms/     Exporteurs: Facebook (CSV), Kijiji (fiche de saisie)
  procedures/    Procédure de retrait stockée comme donnée
adapters/        Adaptateurs: sqlite/journal.js (journal en ajout seulement)
apps/cli/        Ligne de commande: `npm run revente -- aide`
db/schema.sql    Schéma de départ (SQLite; adapter pour PostgreSQL)
tests/           Tests (journal SQLite et ligne de commande inclus), dont un qui interdit au noyau de dépendre des packs
```

## Règles d'architecture

1. Le noyau n'importe jamais `packs/`, `apps/` ni un module externe (vérifié par un test).
2. Tous les montants sont des entiers en cents. Les taux sont des nombres (0.05 = 5 %).
3. Toute action est un événement immuable; les corrections sont de nouveaux événements.
4. Une règle qui change = une nouvelle ligne de paramètre avec version et date d'effet, jamais une modification.
5. Un article n'est « fermé » que lorsque toutes ses annonces sont retirées.

## Ce qui est volontairement absent

Interface mobile, tables de projection SQL (seul le journal est écrit), lieux dans le journal SQLite, stockage des photos, collecteurs de données, évaluation par attributs, paiements, consignation.
Ils s'ajoutent après le pilote, par les ports.

## À faire avant le premier import Facebook

Aligner les en-têtes de `packs/platforms/facebook.js` sur le modèle officiel téléchargé depuis Facebook.

## Prochaines étapes

1. Tables de projection SQL et import des paramètres; PostgreSQL derrière le même port.
2. Application mobile hors ligne (PWA) qui écrit des événements.
3. Migration en TypeScript (les fichiers sont déjà en modules ES avec JSDoc).
4. Pilote chronométré, puis recalibrage des paramètres.