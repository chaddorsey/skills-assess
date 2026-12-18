-- Plan 033, unit D1 (docs/completion/033-D1.md): the guidance endpoints' tables on D1, for
-- apps/activity/src/guidance/server/edge.ts. Additive: nothing of 0001_users.sql is changed, and no row here
-- references a user's slot (a guidance learner is an opaque alias, not a demo user's id).
--   guidance_journal      one row of an interaction journal (interaction.v1), exactly as received; the primary key
--                         (generation, visit, j) makes two rows with one index impossible. Codes only, never text.
--   guidance_assignments  the pilot arm of a learner, assigned once
--   guidance_ledger       one row per governed turn the server was about to send upstream (unit L1), written BEFORE
--                         the call, so the count can only over-state spending
CREATE TABLE guidance_journal (
  generation TEXT NOT NULL,
  visit      TEXT NOT NULL,
  j          INTEGER NOT NULL CHECK (j >= 0),
  line       TEXT NOT NULL,
  at         INTEGER NOT NULL,
  PRIMARY KEY (generation, visit, j)
) WITHOUT ROWID;

CREATE TABLE guidance_assignments (
  learner TEXT PRIMARY KEY NOT NULL,
  arm     TEXT NOT NULL CHECK (arm IN ('wait', 'glance')),
  at      INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE guidance_ledger (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  learner   TEXT NOT NULL,
  operation TEXT NOT NULL,
  micro_usd INTEGER NOT NULL CHECK (micro_usd >= 0),
  at        INTEGER NOT NULL,
  status    TEXT NOT NULL DEFAULT 'reserved'
);
