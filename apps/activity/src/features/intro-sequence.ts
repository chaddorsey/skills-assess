// Plan 029 (docs/plans/2026-12-10-029-intro-triads-investigation.md B3.4, B6): the intro sequence on the page. Unit U6:
// the shared pure predicates live in evidence/intro-sequence.ts (the flood situations, which may import nothing from
// features/, read them) and flood's reader in sims/flooding-model/facts/intro-reader.ts; both are re-exported here, the
// module B6 names.
export * from "../evidence/intro-sequence";
export { floodIntroReader } from "../sims/flooding-model/facts/intro-reader";
