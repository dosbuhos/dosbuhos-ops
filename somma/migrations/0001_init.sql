-- SOMMA Academia de Servicio — initial schema.
-- Faithful port of the Supabase Postgres schema the app ran on at Replit
-- (project mnviawolndemrmjmkpyh), captured 2026-12-03.
-- Postgres -> SQLite notes:
--   integer + nextval()      -> INTEGER PRIMARY KEY AUTOINCREMENT
--   timestamptz + now()      -> TEXT storing ISO-8601 UTC, DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
--   boolean                  -> INTEGER 0/1
CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'staff',
  position      TEXT,
  goal_type     TEXT,
  goal_text     TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX users_username_idx ON users(username);

CREATE TABLE app_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE content_versions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  content    TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX content_versions_created_at_idx ON content_versions(created_at);

CREATE TABLE activity_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX activity_log_user_idx ON activity_log(user_id);
CREATE INDEX activity_log_created_at_idx ON activity_log(created_at);

CREATE TABLE lesson_completions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id    TEXT NOT NULL,
  section      TEXT NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX lesson_completions_user_lesson_section_uniq ON lesson_completions(user_id, lesson_id, section);
CREATE INDEX lesson_completions_user_idx ON lesson_completions(user_id);
CREATE INDEX lesson_completions_lesson_idx ON lesson_completions(lesson_id);
CREATE INDEX lesson_completions_completed_at_idx ON lesson_completions(completed_at);

CREATE TABLE quiz_scores (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id      TEXT NOT NULL,
  section      TEXT NOT NULL,
  score        INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX quiz_scores_user_idx ON quiz_scores(user_id);
CREATE INDEX quiz_scores_quiz_idx ON quiz_scores(quiz_id);
CREATE INDEX quiz_scores_user_quiz_idx ON quiz_scores(user_id, quiz_id);
CREATE INDEX quiz_scores_completed_at_idx ON quiz_scores(completed_at);

CREATE TABLE resource_completions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id   TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  completed_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX resource_completions_user_resource_uniq ON resource_completions(user_id, resource_id);
CREATE INDEX resource_completions_user_idx ON resource_completions(user_id);
CREATE INDEX resource_completions_completed_at_idx ON resource_completions(completed_at);

CREATE TABLE practical_sessions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id   TEXT NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  status       TEXT NOT NULL DEFAULT 'pending',
  verified_at  TEXT,
  verified_by  INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX practical_sessions_user_session_uniq ON practical_sessions(user_id, session_id);
CREATE INDEX practical_sessions_user_idx ON practical_sessions(user_id);
CREATE INDEX practical_sessions_status_idx ON practical_sessions(status);
CREATE INDEX practical_sessions_completed_at_idx ON practical_sessions(completed_at);

CREATE TABLE flashcard_sessions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  deck_type    TEXT NOT NULL DEFAULT 'wine',
  cards_viewed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX flashcard_sessions_user_idx ON flashcard_sessions(user_id);
CREATE INDEX flashcard_sessions_completed_at_idx ON flashcard_sessions(completed_at);

CREATE TABLE certifications (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  certified_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX certifications_certified_at_idx ON certifications(certified_at);

CREATE TABLE table_reading_attempts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scenario_id  INTEGER NOT NULL,
  category     TEXT NOT NULL,
  choice_index INTEGER NOT NULL,
  correct      INTEGER NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX table_reading_attempts_user_idx ON table_reading_attempts(user_id);
CREATE INDEX table_reading_attempts_user_scenario_idx ON table_reading_attempts(user_id, scenario_id);
CREATE INDEX table_reading_attempts_created_at_idx ON table_reading_attempts(created_at);
