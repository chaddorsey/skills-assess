// The external source (plan Unit E8): what an outside proposer reads
// (`snapshot`) and how it answers (`propose`), and the recorded-proposal mode
// that stands in for a model. Nothing here calls a model or the network
// (KE10). Read docs/completion/E8.md.
export { createExternal, validateProposal, type External, type ExternalOptions, type ProposalResult, type Validated } from "./propose";
export { buildSnapshot, recentDecisions, truncateStrings, type SnapshotInput } from "./snapshot";
export { buildSnapshotSchema, SNAPSHOT_FIELDS, SNAPSHOT_OPTIONAL_FIELDS } from "./snapshot-schema";
export { checkWords, type WordsCheck } from "./rules";
export {
  createRecordedProposer,
  modelParam,
  parseRecordedFile,
  triggerOf,
  type ModelParam,
  type RecordedFile,
  type RecordedProposal,
  type RecordedProposer,
  type RecordedProposerStatus,
} from "./recorded";
