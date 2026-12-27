# Revente App � v0.2 (noyau + journal SQLite + ligne de commande)

Noyau test� d'une application d'achat-revente d'objets d'occasion (Montr�al d'abord).
Noyau sans d�pendance (Node 20 ou plus). Seul l'adaptateur SQLite utilise `better-sqlite3` (`npm install`). Lancer les tests: `npm test` (ou `node --test tests/`).

## Structure

```
core/            Domaine pur: calculs, statistiques, param�tres, �v�nements, ports (aucune d�pendance ext�rieure)
  domain/        money, calc, stats, params, events, ids
  ports/         contrats que les modules doivent respecter
packs/           Modules interchangeables
  geo/           Param�tres versionn�s (noyau, pays, province, ville, niche, plateforme)
  platforms/     Exporteurs: Facebook (CSV), Kijiji (fiche de saisie)
  procedures/    Proc�dure de retrait stock�e comme donn�e
adapters/        Adaptateurs: sqlite/journal.js (journal en ajout seulement)
apps/cli/        Ligne de commande: `npm run revente -- aide`
db/schema.sql    Sch�ma de d�part (SQLite; adapter pour PostgreSQL)
tests/           Tests (journal SQLite et ligne de commande inclus), dont un qui interdit au noyau de d�pendre des packs
```

## R�gles d'architecture

1. Le noyau n'importe jamais `packs/`, `apps/` ni un module externe (v�rifi� par un test).
2. Tous les montants sont des entiers en cents. Les taux sont des nombres (0.05 = 5 %).
3. Toute action est un �v�nement immuable; les corrections sont de nouveaux �v�nements.
4. Une r�gle qui change = une nouvelle ligne de param�tre avec version et date d'effet, jamais une modification.
5. Un article n'est � ferm� � que lorsque toutes ses annonces sont retir�es.

## Ce qui est volontairement absent

Interface mobile, tables de projection SQL (seul le journal est �crit), lieux dans le journal SQLite, stockage des photos, collecteurs de donn�es, �valuation par attributs, paiements, consignation.
Ils s'ajoutent apr�s le pilote, par les ports.

## � faire avant le premier import Facebook

Aligner les en-t�tes de `packs/platforms/facebook.js` sur le mod�le officiel t�l�charg� depuis Facebook.

## Prochaines �tapes

1. Tables de projection SQL et import des param�tres; PostgreSQL derri�re le m�me port.
2. Application mobile hors ligne (PWA) qui �crit des �v�nements.
3. Migration en TypeScript (les fichiers sont d�j� en modules ES avec JSDoc).
4. Pilote chronom�tr�, puis recalibrage des param�tres.