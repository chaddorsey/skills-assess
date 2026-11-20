import type {
  FrameVariable,
  Level2Letter,
  Level2Marker,
  RunCodesFacts,
  RunSetupFacts,
  StreakFacts,
  StreakKind,
} from "@hazbot/contracts";
import { zonesDifferOn } from "./compare";
import { sameSetting, sameZones } from "./setup";

// The researchers' level 2 / level 3 run coding, ported from
// /Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/src/island/rules.py
// (which matches their scripted codes on 852 of 852 students), generalised
// from two zones to any number and from drought to the page's target
// variable. With two zones and target "drought" it is rules.py exactly; the
// parity test (parity.test.ts) checks that against rules.py itself.

// rules.py `letter`.
export function letterOf(setup: RunSetupFacts, target: FrameVariable | null): Level2Letter {
  const d = zonesDifferOn(setup);
  const upper = d.length === 0 ? "N" : d.length > 1 ? "M" : d[0] === target ? "O" : "I";
  return (setup.oneSparkPerZone ? upper : upper.toLowerCase()) as Level2Letter;
}

// rules.py `marker`, with the calibration its comment records: a change to
// the control variables still counts as a tweak, and a change in spark state
// (good <-> not good) starts a new letter.
export function markerOf(prev: RunSetupFacts, cur: RunSetupFacts): Level2Marker | null {
  if (sameSetting(prev, cur)) return "=";
  if (sameZones(prev, cur)) return "*";
  const dp = zonesDifferOn(prev);
  const dr = zonesDifferOn(cur);
  // rules.py also requires every variable outside `dr` to be equal across the
  // zones; that holds by the definition of `dr`, so it is not repeated.
  const sameDiff = dp.length === dr.length && dp.every((v, i) => v === dr[i]);
  if (prev.oneSparkPerZone === cur.oneSparkPerZone && sameDiff) return "+";
  return null;
}

export interface CodedRun {
  readonly letter: Level2Letter;
  readonly marker: Level2Marker | null;
}

export function codeRuns(setups: readonly RunSetupFacts[], target: FrameVariable | null): CodedRun[] {
  return setups.map((s, i) => ({ letter: letterOf(s, target), marker: i === 0 ? null : markerOf(setups[i - 1]!, s) }));
}

export const symbolOf = (r: CodedRun): string => r.marker ?? r.letter;

// rules.py `units` + `unit_class` + `level3`, keeping which runs each streak spans.
export function streaksOf(coded: readonly CodedRun[]): StreakFacts[] {
  const units: { symbols: string; runs: number[] }[] = [];
  coded.forEach((r, i) => {
    const sym = symbolOf(r);
    const last = units.at(-1);
    if ("=*+".includes(sym) && last) {
      last.symbols += sym;
      last.runs.push(i + 1);
    } else units.push({ symbols: sym, runs: [i + 1] });
  });
  const classOf = (u: string): StreakKind =>
    u[0] === "O" && u.slice(1).includes("+") ? "C" : u[0] === "I" && u.slice(1).includes("+") ? "c" : "E";
  const streaks: { kind: StreakKind; runs: number[] }[] = [];
  for (const u of units) {
    const kind = classOf(u.symbols);
    const last = streaks.at(-1);
    if (last && last.kind === kind) last.runs.push(...u.runs);
    else streaks.push({ kind, runs: [...u.runs] });
  }
  return streaks;
}

// rules.py `sim_group`: only upper-case letters count.
export function simGroupOf(level2: string): RunCodesFacts["simGroup"] {
  if (level2 === "") return 0;
  return level2.includes("O") ? 4 : level2.includes("I") ? 3 : level2.includes("M") ? 2 : 1;
}

// rules.py `ec_group`.
export function ecGroupOf(level3: string, hasRuns: boolean): RunCodesFacts["ecGroup"] {
  if (!hasRuns) return 0;
  if (!level3.includes("C")) return 1;
  if ([...level3].every((c) => c === "C")) return 2;
  return level3[0] === "C" ? 3 : 4;
}

export function runCodes(setups: readonly RunSetupFacts[], target: FrameVariable | null): RunCodesFacts {
  const coded = codeRuns(setups, target);
  const level2 = coded.map(symbolOf).join("");
  const streaks = streaksOf(coded);
  const level3 = streaks.map((s) => s.kind).join("");
  return { level2, level3, streaks, simGroup: simGroupOf(level2), ecGroup: ecGroupOf(level3, setups.length > 0) };
}
