// Flood's run data (plan 004, K5): an empty slot made by S3 and filled by S5,
// so that S5 does not edit adapter.ts. While this is null the adapter has no
// `runData` member (K7: absent, not stubbed).
//
// S5: setup is `SimulationStarted`'s payload; outcome is the `outcome` of
// `SimulationEnded` (FLOOD §3). Export a `SimRunData` here; the adapter picks
// it up as `runData` with no other change (`FloodParts["runData"]` is the
// type of this export, so narrowing the annotation here narrows the adapter).

import type { SimRunData } from "@hazbot/contracts";

export const floodRunData: SimRunData<unknown, unknown, unknown> | null = null;
