# État du projet revente-app

Dernière mise à jour: 2026-12-28

## Fait (sur GitHub, branche main)
- Noyau: calculs de prix minimal, marges, frais de plateformes, répartition au cent près.
- Journal d'événements (SQLite), fiches, estimations, rareté des modèles.
- Annonces en français et en anglais (traduction des couleurs, matières, mesures).
- Photos: réduction WebP 1600 px (packs/photos/reduire.js).
- Nettoyage des originaux 60 jours après la vente (npm run nettoyer, aperçu par défaut).
- Tests: 107 confirmés à l'écran, 110 attendus avec les tests de ventes-journal (à reconfirmer).

## En cours / à valider
- npm run nettoyer: aperçu à vérifier sur le vrai journal.
- Essai de la réduction sur de vraies photos (HEIC non géré).

## Prochaines étapes (ordre proposé)
1. Commande pour réduire les photos d'un article.
2. Veille interne: recalcul nocturne depuis le journal, rapport texte dans rapports/ (sans réseau).
3. Tâche planifiée Windows pour lancer la veille la nuit.
4. Analyse de rentabilité: marge par plateforme, par trajet, délai de vente.
5. Contexte démographique: données ouvertes de Statistique Canada, importées à la main.
6. Suivi d'annonces actives sur les sources autorisées.

## Décisions en attente
- Heure de la veille et PC allumé.
- Sources externes autorisées (Kijiji exclu sans autorisation écrite).
- Besoin de gérer les photos HEIC.
