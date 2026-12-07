CREATE TABLE IF NOT EXISTS results (
 result_id TEXT PRIMARY KEY NOT NULL,
 country_code TEXT NOT NULL CHECK(length(country_code)=2),
 hero_key TEXT NOT NULL,
 type_key TEXT NOT NULL,
 quiz_version TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS results_version_country ON results(quiz_version,country_code);
CREATE INDEX IF NOT EXISTS results_version_hero ON results(quiz_version,hero_key);
CREATE INDEX IF NOT EXISTS results_version_type ON results(quiz_version,type_key);
-- A short-lived hash of an already consumed bot-check token, never the token or IP.
CREATE TABLE IF NOT EXISTS consumed_tokens (token_hash TEXT PRIMARY KEY NOT NULL, expires_at INTEGER NOT NULL);
