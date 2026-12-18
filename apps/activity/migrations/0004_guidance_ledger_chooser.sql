-- Plan 033, unit C1 (docs/completion/033-C1.md): the chooser route (`POST /api/guidance/choose`) counts every call it
-- is about to make to its model provider in the SAME ledger, BEFORE the call. Additive: four nullable columns.
--   provider       which upstream the row is for (`openai`); NULL on the rows of governed Learn turns (unit L1)
--   http_status    the upstream's HTTP status, once it answered
--   input_tokens, output_tokens   what the upstream reported it used
-- A chooser row costs 0 micro-USD in this ledger (the provider bills the owner's account directly), so the Learn
-- budget's sum is unchanged; the chooser's limit is a COUNT of rows with provider = 'openai'. The route fails closed
-- (no upstream call) on a database without these columns.
ALTER TABLE guidance_ledger ADD COLUMN provider TEXT;
ALTER TABLE guidance_ledger ADD COLUMN http_status INTEGER;
ALTER TABLE guidance_ledger ADD COLUMN input_tokens INTEGER;
ALTER TABLE guidance_ledger ADD COLUMN output_tokens INTEGER;
