// Tier × source permission (R16). The table is DEFAULT_PERMISSIONS unless a
// lesson passes another. Anything not explicitly `true` is denied.

import { ACTION_SPECS, DEFAULT_PERMISSIONS } from "@hazbot/contracts";
import type { Action, ActionType, Permissions, Source, Tier } from "@hazbot/contracts";
import type { Rejection } from "./validate";

export function tierOf(type: ActionType): Tier {
  return ACTION_SPECS[type].tier;
}

export type PermissionCheck = { readonly ok: true; readonly tier: Tier } | Rejection;

export function checkPermission(
  source: Source,
  action: Action,
  permissions: Permissions = DEFAULT_PERMISSIONS,
): PermissionCheck {
  const tier = tierOf(action.type);
  const row = (permissions as Partial<Permissions>)[source];
  if (row?.[tier] === true) return { ok: true, tier };
  return {
    ok: false,
    code: "not-permitted",
    reason: `${action.type} is in the ${tier} tier, which is off for the ${source} source`,
  };
}
