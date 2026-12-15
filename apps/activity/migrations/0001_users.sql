-- Plan 032, unit CF1 (docs/completion/032-CF.md): the shared backing's tables on D1, for users/server/edge.ts.
-- The dev server keeps the same things as files (docs/completion/029-DU2.md section 3); here:
--   users    one row per SLOT: the live user's id, or `<id>.<n>` for the user before its n-th reset (DU-D9, at most 3)
--   entries  a record entry, exactly as received (JSON.stringify of the parsed body); the primary key
--            (slot, sim, seq) makes two entries with one seq impossible
--   marks    a mark's value in the row, or (over 1,000,000 bytes) the R2 key it is kept under; exactly one is set
--   pieces   a content piece: the R2 key of its value (pictures, end states, replays never sit in D1)
-- Every child row follows its user: ON UPDATE CASCADE (a reset renames the user's slot) and ON DELETE CASCADE (an old
-- backup dropped). D1 enforces foreign keys (developers.cloudflare.com/d1/sql-api/foreign-keys/).
CREATE TABLE users (
  slot  TEXT PRIMARY KEY NOT NULL,
  made  INTEGER NOT NULL,
  place TEXT
);

CREATE TABLE entries (
  slot TEXT NOT NULL REFERENCES users (slot) ON UPDATE CASCADE ON DELETE CASCADE,
  sim  TEXT NOT NULL,
  seq  INTEGER NOT NULL CHECK (seq >= 1),
  line TEXT NOT NULL,
  PRIMARY KEY (slot, sim, seq)
) WITHOUT ROWID;

CREATE TABLE marks (
  slot   TEXT NOT NULL REFERENCES users (slot) ON UPDATE CASCADE ON DELETE CASCADE,
  mkey   TEXT NOT NULL,
  value  TEXT,
  object TEXT,
  CHECK ((value IS NULL) <> (object IS NULL)),
  PRIMARY KEY (slot, mkey)
) WITHOUT ROWID;

CREATE TABLE pieces (
  slot   TEXT NOT NULL REFERENCES users (slot) ON UPDATE CASCADE ON DELETE CASCADE,
  sim    TEXT NOT NULL,
  item   TEXT NOT NULL,
  piece  TEXT NOT NULL,
  object TEXT NOT NULL,
  PRIMARY KEY (slot, sim, item, piece)
) WITHOUT ROWID;

CREATE INDEX pieces_by_object ON pieces (object);
CREATE INDEX marks_by_object ON marks (object) WHERE object IS NOT NULL;
