// Types for run.js (plain JavaScript, served as is from the simulation's bundle).

export declare const LAB_RUN_FORMAT: number;
export declare const LAB_BUILD: string;
export declare const LAB_BREEDS: readonly string[];

export interface ShellModelState {
  readonly format: number;
  readonly ticks: number;
  readonly breeds: { readonly [breed: string]: Float64Array };
}
export interface ShellRunRecord {
  readonly format: number;
  readonly interactive: string;
  readonly seed: number;
  readonly template: string;
  readonly rainProbability: number | null;
  readonly evapProbability: number | null;
  readonly started: { readonly [key: string]: unknown } | null;
  readonly readyAtStart: boolean | null;
  readonly startHash: number | null;
  readonly ticks: number;
  readonly hashes: number[];
  readonly inputs: { readonly kind: "rain"; readonly tick: number; readonly value: number }[];
  readonly consistent: boolean;
}
export interface ShellProgress {
  readonly ticks: number;
  readonly firstDifference: { readonly tick: number; readonly recorded: number; readonly replayed: number } | null;
}

export declare function modelStateOf(app: any): ShellModelState;
export declare function stateHash(app: any): number;
export declare function readyToStep(app: any): boolean;
export declare function templateLoaded(app: any): boolean;
export declare function surfaceFlags(app: any): "set" | "unset" | "mixed";
export declare function clearSurfaceFlags(app: any): void;
export declare function setSurfaceFlags(app: any): void;
export declare function createRecorder(o: { interactive: string; seed: number; template: string }): {
  readonly record: ShellRunRecord;
  start(data: unknown): void;
  beforeStep(app: any): void;
  view(app: any): ShellRunRecord;
  afterStep(app: any): void;
};
export declare function recordWithState(record: unknown, state: unknown): any;
export declare function recordProblem(x: any): string | null;
export declare function createReplay(
  record: any,
  load: number,
): {
  readonly load: number;
  readonly record: any;
  readonly own: ShellRunRecord;
  ticks(): number;
  firstDifference(): ShellProgress["firstDifference"];
  begin(app: any): string | null;
  advance(app: any, to: number, budgetMs: number, now: () => number): ShellProgress;
  checkpoint(app: any, rng: unknown): any;
  restore(app: any, cp: any, restoreRng: (s: any) => void): string | null;
};
export declare function withSeed(url: string, seed: number): string;
