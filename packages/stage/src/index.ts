// The stage's public surface (plan Unit 4). All positions are viewport pixels:
// origin at the viewport's top-left, x right, y down — the same space as
// `getBoundingClientRect()`.
export { Stage } from "./stage";
export type { StageOptions, ScreenPoint, Updatable, DegradedReason, DegradedListener } from "./stage";
export { Character, RigContractError, describeLoadedRig } from "./character";
export type { CharacterLoadOptions, MoveOptions, Gait, PlayOptions, ClipName } from "./character";
export { SpeechBubble, RECENT_LIMIT } from "./speech";
export type { SpeechLine, SpeechOptions } from "./speech";
export { CursorPath, PROFILES, sampleAt, runPath, arcPath } from "./timeline";
export type { Point, FrameSource, ProfileName, RunPathOptions } from "./timeline";
export { DemoCursor } from "./cursor";
export type { DemoCursorOptions } from "./cursor";
export { EmoteBubble, ZzzPuffs, preloadEmoteFont, DEFAULT_FONT_URL } from "./emotes";
export { PointDouble, parsePointColor } from "./props";
export type { PointDoubleOptions } from "./props";
export * from "./rig-contract";
