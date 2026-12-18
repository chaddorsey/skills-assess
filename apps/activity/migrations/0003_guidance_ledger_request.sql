-- Plan 033, unit L1 follow-up (docs/completion/033-L1.md, "Turn 3's request ID"): the provider's request ID of each
-- governed turn is kept with its ledger row, so every charged turn can be traced without relying on the page.
-- Additive: one nullable column. The server writes it only when the column exists (guidance/server/turns.ts), so a
-- database without this migration keeps working.
ALTER TABLE guidance_ledger ADD COLUMN request_id TEXT;
