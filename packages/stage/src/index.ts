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
// The Hazbot family on the stage (plan Unit F2).
export { FamilyCharacter, FamilyContractError, DEFAULT_UNIT_PIXELS, VISOR_MATERIALS, posedVertices, rectOf, rectsIntersect, MIRRORED_CLIPS, mirrorName } from "./family-character";
export type { FamilyManifest, FamilyLoadOptions, FamilyAssetUrls, CharacterRoutine } from "./family-character";
export { TableSetup, setUpTable, TABLE_TIMING, TABLE_SECONDS, TABLE_SETUP_SECONDS, TABLE_PHASES, TABLE_SETUP_PHASES, SIDESTEP_SECONDS, PACK_SECONDS, CLOTH_TEXT, CLOTH_INK, TABLE_SIGN_TEXT, TABLE_SIGN_CELL, phaseAt as tablePhaseAt, walkProgress as tableWalkProgress } from "./table-routine";
export type { TableSetupOptions, TablePhase, TableEntrance } from "./table-routine";
export { SignProp, SIGN_DEFAULTS } from "./sign-prop";
export type { Hand, SignOptions, SignState, SignHost, SignPlayOptions } from "./sign-prop";
export { SIGN_TEXT_MIN_PX, layoutSignText, canvasMeasure, drawSignText, wrap as wrapSignText } from "./sign-text";
export type { SignTextLayout, SignTextOptions, Measure } from "./sign-text";
export { ScreenCard, contentTexture } from "./screen-card";
export type { CardContent, ScreenCardSpec } from "./screen-card";
export { familyRigFromGlb } from "./family-rig-bytes";
