-- SchÃ©ma de dÃ©part (compatible SQLite; types Ã  adapter pour PostgreSQL: UUID, TIMESTAMPTZ, JSONB).
-- Montants en cents (INTEGER). Le journal est la source de vÃ©ritÃ©; les autres tables sont des projections.
PRAGMA foreign_keys = ON;

CREATE TABLE lieu (
  id TEXT PRIMARY KEY, parent_id TEXT REFERENCES lieu(id), type TEXT NOT NULL CHECK (type IN ('pays','province','ville','arrondissement')), nom TEXT NOT NULL
);
CREATE TABLE evenement (
  id TEXT PRIMARY KEY, at TEXT NOT NULL, type TEXT NOT NULL, lieu_id TEXT REFERENCES lieu(id),
  source TEXT NOT NULL DEFAULT 'saisie', confiance REAL NOT NULL DEFAULT 1 CHECK (confiance BETWEEN 0 AND 1), payload TEXT NOT NULL
);
CREATE INDEX idx_evenement_type_at ON evenement(type, at);
CREATE TABLE parametre (
  id INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT NOT NULL, valeur TEXT NOT NULL,
  portee TEXT NOT NULL CHECK (portee IN ('noyau','pays','province','ville','niche','plateforme')), id_portee TEXT,
  version INTEGER NOT NULL, valid_du TEXT NOT NULL, valid_au TEXT, source TEXT,
  UNIQUE (cle, portee, id_portee, version)
);
CREATE TABLE niche (id TEXT PRIMARY KEY, nom TEXT NOT NULL, etat TEXT NOT NULL DEFAULT 'hypothese' CHECK (etat IN ('hypothese','test','croissance','maturite','declin','abandon')));
CREATE TABLE source_approvisionnement (id TEXT PRIMARY KEY, nom TEXT NOT NULL, type TEXT NOT NULL, lieu_id TEXT REFERENCES lieu(id), adresse TEXT);
CREATE TABLE tournee (id TEXT PRIMARY KEY, date TEXT NOT NULL, destination TEXT NOT NULL, mode_transport TEXT, frais_trajet_cents INTEGER NOT NULL DEFAULT 0, autres_frais_cents INTEGER NOT NULL DEFAULT 0, duree_minutes INTEGER);
CREATE TABLE article (
  id TEXT PRIMARY KEY, niche_id TEXT REFERENCES niche(id), source_id TEXT REFERENCES source_approvisionnement(id), tournee_id TEXT REFERENCES tournee(id),
  titre TEXT, description TEXT, etat TEXT, statut TEXT NOT NULL DEFAULT 'cree' CHECK (statut IN ('cree','achete','publie','vendu_a_retirer','ferme','rebut')),
  prix_achat_cents INTEGER, taxes_cents INTEGER DEFAULT 0, remise_cents INTEGER DEFAULT 0, emballage_cents INTEGER DEFAULT 0, localisation TEXT
);
CREATE TABLE photo (id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES article(id), role TEXT NOT NULL, chemin TEXT NOT NULL, ordre INTEGER DEFAULT 0);
CREATE TABLE annonce (
  id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES article(id), plateforme TEXT NOT NULL, lien TEXT,
  prix_fort_cents INTEGER, prix_plancher_cents INTEGER, active INTEGER NOT NULL DEFAULT 1, publiee_le TEXT, retiree_le TEXT
);
-- Une seule annonce active par article et par plateforme (rÃ¨gle anti-doublon).
CREATE UNIQUE INDEX uq_annonce_active ON annonce(article_id, plateforme) WHERE active = 1;
CREATE TABLE vente (id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES article(id), plateforme TEXT NOT NULL, prix_cents INTEGER NOT NULL, frais_cents INTEGER DEFAULT 0, livraison_cents INTEGER DEFAULT 0, vendu_le TEXT NOT NULL);
CREATE TABLE effort (id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES article(id), phase TEXT NOT NULL, minutes INTEGER NOT NULL CHECK (minutes >= 0));
CREATE TABLE comparable (
  id TEXT PRIMARY KEY, reference_id TEXT, niche_id TEXT REFERENCES niche(id), vendu_le TEXT, prix_cents INTEGER NOT NULL, etat TEXT,
  plateforme TEXT, source TEXT NOT NULL, licence TEXT NOT NULL, confiance REAL DEFAULT 1
);
CREATE TABLE signal (id TEXT PRIMARY KEY, niche_id TEXT REFERENCES niche(id), lieu_id TEXT REFERENCES lieu(id), indicateur TEXT NOT NULL, valeur REAL NOT NULL, unite TEXT, mesure_le TEXT NOT NULL, source TEXT NOT NULL, confiance REAL DEFAULT 1);
