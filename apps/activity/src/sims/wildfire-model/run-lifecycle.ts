// Wildfire's run lifecycle (plan 004, K6, unit S4): the existing run tracker,
// unchanged. `createRunTracker` stays in `evidence/runs.ts` because the engine
// imports it from there (K1, K5); this module only wraps it as the adapter's
// member, so the record, the derivation and the engine share one set of rules.

import type { SimRunLifecycle } from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";

export const wildfireRunLifecycle: SimRunLifecycle = { create: createRunTracker };
