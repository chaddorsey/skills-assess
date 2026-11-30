// Flood's run lifecycle (plan 004, K6): an empty slot made by S3 and filled
// by S5, so that S5 does not edit adapter.ts. While this is null the adapter
// has no `runLifecycle` member (K7: absent, not stubbed).
//
// S5: export a `SimRunLifecycle` here deciding K6's four cases. The adapter
// picks it up as `runLifecycle` with no other change.

import type { SimRunLifecycle } from "@hazbot/contracts";

export const floodRunLifecycle: SimRunLifecycle | null = null;
