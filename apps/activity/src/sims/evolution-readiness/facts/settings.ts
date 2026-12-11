// Plan 023, unit EC7 (decision D6, layer 1): the settings of a stretch of the record, from the events of plan 022's
// frozen interface (contracts ER_EVENTS, K8). Pure: no page global, no clock.
//
// What a student sets on an Evolution Readiness page is not a panel of values, as flood's is: it is what they put in
// the field (`OrganismsAdded {species, count, button}`), what they take out (`OrganismsRemoved {species}`), the page's
// own controls (`ControlChanged {id, value}`: the mountain's height, the rain, the dam, the speed), and where they move
// a plant (`AgentCarried {species, from, to}`). So the settings are kept two ways:
//  - as the list of every act, in order, with its seq (added, removed, controls, tools, inspected, carried);
//  - as one value per setting id (`values`, ER_SETTING_IDS), the form the claims machinery compares runs by
//    (claims/runs.ts `RunView.global`) and a sentence starter names (S9, ../starter-vocabulary.ts).
//
// The setting ids and how each value is read (null: the stretch did not set it):
//  - `plants`, `rabbits`, `hawks`, `foxes`: how many of that kind the student added (0 when none). A kind is read from
//    the species name the shell logs (the species files' `speciesName`: "varied plants" and "fast plants" are plants);
//  - `removed`: the kinds the student removed, in order of first removal, joined with "," (null when none);
//  - `seed-type`: the add buttons the student planted plants with, sorted and joined with "," ("add-1,add-3"): on the
//    pages with three seed packets each button is one kind of seed;
//  - `place`: how many organisms the student carried to another place (0 when none);
//  - `mountain-height`: the last height chosen, 1 (Low) to 5 (High), from the radios `mountains1` … `mountains5`
//    (`value: true` when one becomes checked);
//  - `rain`: the last value of `water-level-select` ("Most", "Medium", "Least");
//  - `dam`: "built" after `build-button`, "removed" after `remove-button` (the last of the two);
//  - `speed`: the last value of the speed slider (`speed-slider`);
//  - `steering`: how many times the student pressed an arrow (`up`, `left`, `right`, `down`).
import type { EvidenceEntry, StudentEventEntry } from "@hazbot/contracts";

export const ER_SETTING_IDS = ["plants", "rabbits", "hawks", "foxes", "removed", "seed-type", "place", "mountain-height", "rain", "dam", "speed", "steering"] as const;
export type ErSettingId = (typeof ER_SETTING_IDS)[number];
export type ErSettingValue = string | number | null;

// The kinds of organism, by the species names the models use (interactives/species/*.coffee `speciesName`).
export const ER_KINDS = ["plants", "rabbits", "hawks", "foxes"] as const;
export type ErKind = (typeof ER_KINDS)[number];
export const ER_SPECIES_KIND: { readonly [species: string]: ErKind } = {
  "varied plants": "plants",
  "fast plants": "plants",
  rabbits: "rabbits",
  hawks: "hawks",
  foxes: "foxes",
};
export const kindOf = (species: unknown): ErKind | null => (typeof species === "string" ? (ER_SPECIES_KIND[species] ?? null) : null);

export interface ErPoint {
  readonly x: number;
  readonly y: number;
}

export interface ErSettings {
  readonly added: readonly { readonly seq: number; readonly species: string; readonly kind: ErKind | null; readonly count: number; readonly button: string | null }[];
  readonly removed: readonly { readonly seq: number; readonly species: string; readonly kind: ErKind | null }[];
  readonly controls: readonly { readonly seq: number; readonly id: string; readonly value: string | number | boolean | null }[];
  readonly tools: readonly { readonly seq: number; readonly tool: string }[];
  readonly inspected: readonly { readonly seq: number; readonly species: string; readonly properties: { readonly [k: string]: unknown } }[];
  readonly carried: readonly { readonly seq: number; readonly species: string; readonly from: ErPoint | null; readonly to: ErPoint | null }[];
  readonly values: { readonly [S in ErSettingId]: ErSettingValue };
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);
const point = (v: unknown): ErPoint | null => {
  const p = obj(v);
  return typeof p.x === "number" && typeof p.y === "number" ? { x: p.x, y: p.y } : null;
};
const controlValue = (v: unknown): string | number | boolean | null => (typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? v : null);

const MOUNTAIN = /^mountains([1-5])$/;
const ARROWS = new Set(["up", "left", "right", "down"]);

// The settings of the student-event entries given (the caller chooses the stretch: a run, or the whole page).
export function readSettings(entries: readonly EvidenceEntry[]): ErSettings {
  const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event");
  const added: ErSettings["added"][number][] = [];
  const removed: ErSettings["removed"][number][] = [];
  const controls: ErSettings["controls"][number][] = [];
  const tools: ErSettings["tools"][number][] = [];
  const inspected: ErSettings["inspected"][number][] = [];
  const carried: ErSettings["carried"][number][] = [];
  for (const e of events) {
    const d = obj(e.data);
    switch (e.name) {
      case "OrganismsAdded": {
        const species = str(d.species) ?? "";
        const count = typeof d.count === "number" && Number.isFinite(d.count) ? d.count : 0;
        added.push({ seq: e.seq, species, kind: kindOf(species), count, button: str(d.button) });
        break;
      }
      case "OrganismsRemoved": {
        const species = str(d.species) ?? "";
        removed.push({ seq: e.seq, species, kind: kindOf(species) });
        break;
      }
      case "ControlChanged": {
        const id = str(d.id);
        if (id !== null) controls.push({ seq: e.seq, id, value: controlValue(d.value) });
        break;
      }
      case "ToolSelected":
        tools.push({ seq: e.seq, tool: str(d.tool) ?? "none" });
        break;
      case "AgentInspected":
        inspected.push({ seq: e.seq, species: str(d.species) ?? "", properties: obj(d.properties) });
        break;
      case "AgentCarried":
        carried.push({ seq: e.seq, species: str(d.species) ?? "", from: point(d.from), to: point(d.to) });
        break;
    }
  }
  const addedOf = (k: ErKind) => added.filter((a) => a.kind === k).reduce((n, a) => n + a.count, 0);
  const removedKinds = [...new Set(removed.map((r) => r.kind ?? r.species))];
  const seedButtons = [...new Set(added.filter((a) => a.kind === "plants" && a.button !== null).map((a) => a.button!))].sort();
  let mountain: number | null = null;
  let rain: string | null = null;
  let dam: string | null = null;
  let speed: number | null = null;
  let steering = 0;
  for (const c of controls) {
    const m = MOUNTAIN.exec(c.id);
    if (m && c.value === true) mountain = Number(m[1]);
    else if (c.id === "water-level-select" && typeof c.value === "string") rain = c.value;
    else if (c.id === "build-button") dam = "built";
    else if (c.id === "remove-button") dam = "removed";
    else if (c.id === "speed-slider" && typeof c.value === "number") speed = c.value;
    else if (ARROWS.has(c.id)) steering++;
  }
  return {
    added,
    removed,
    controls,
    tools,
    inspected,
    carried,
    values: {
      plants: addedOf("plants"),
      rabbits: addedOf("rabbits"),
      hawks: addedOf("hawks"),
      foxes: addedOf("foxes"),
      removed: removedKinds.length > 0 ? removedKinds.join(",") : null,
      "seed-type": seedButtons.length > 0 ? seedButtons.join(",") : null,
      place: carried.length,
      "mountain-height": mountain,
      rain,
      dam,
      speed,
      steering,
    },
  };
}
