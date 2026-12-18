// Plan 033, unit O2 (docs/completion/033-O2.md): the pictures a question or the tutor surface may show. A closed list:
// an action names a picture by ID, and an ID this list does not hold is refused (realisers/owl.ts), so nothing on the
// page ever points at a file that is not here. Every entry is a MODULE picture already committed under
// apps/activity/public/resource-media/ (SOURCES.md there gives each file's source; the owner cleared the module's
// pictures for product use on 2026-12-08). `alt` says what the picture shows and gives away no answer; it is required.
// The alt texts are drafts written for unit O2, not reviewed wording. Pure data: no DOM, no fetch.
export interface PictureEntry {
  readonly id: string;
  // Under apps/activity/public/, as the page requests it (features/resources.ts RESOURCE_MEDIA_BASE).
  readonly path: string;
  readonly alt: string;
  // The module's own ID for the picture (SOURCES.md), so a reviewer can find where the curriculum shows it.
  readonly source: string;
}

export const PICTURES: readonly PictureEntry[] = [
  {
    id: "wildfire-drought-and-normal",
    path: "resource-media/wildfire/DryandRainySeasons2.jpg",
    alt: "Two photos of grassy hills. Photo 1, labelled Drought: dry, tan grass. Photo 2, labelled Normal Conditions: green grass and yellow flowers.",
    source: "372290-ManagedInteractive (Wildfire A2P3)",
  },
  {
    id: "wildfire-two-forests",
    path: "resource-media/wildfire/2typesofforest.jpg",
    alt: "Two photos of forests. Left, labelled Forest: standing trees with green plants on a clear forest floor. Right, labelled Forest with Suppression: fallen logs and dead branches piled between bare trees.",
    source: "CI-a3p3-369441 (Wildfire A3P3)",
  },
  {
    id: "flood-turkey-river-town",
    path: "resource-media/flood/TurkeyRiverCityFlood.jpg",
    alt: "A photo from the air of a small town with a wide brown river running through its middle, water reaching the buildings along both banks.",
    source: "CI-a2p2-22274 (Flood A2P2)",
  },
  {
    id: "flood-levee-wall",
    path: "resource-media/flood/Twall-Iwall-2.jpg",
    alt: "A photo taken along the top of a concrete wall. Water is on the left side of the wall; dry ground, a road and houses are on the right, lower than the water.",
    source: "CI-a4p4-22352 (Flood A4P4)",
  },
];

export const pictureById = (id: string): PictureEntry | null => PICTURES.find((p) => p.id === id) ?? null;
// The address the page asks for.
export const pictureUrl = (p: PictureEntry): string => `/${p.path}`;
