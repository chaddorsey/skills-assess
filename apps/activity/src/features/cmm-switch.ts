// Plan 024, unit CM1 (CM-D2; docs/completion/024-CM1.md): the `cmm=1` switch's parsing only ("Change my mind" replaces
// the "Prove me wrong" card's presentation of a counterclaim; features/change-my-mind.ts). In no defaults profile (the
// profile swap is unit CM2's, CM-Q2). Without it nothing of the session exists and the page is unchanged.
import { proveOn } from "./prove-switch";

export const CMM_PARAM = "cmm";
export const cmmOn = (search: string): boolean => new URLSearchParams(search).get(CMM_PARAM) === "1";

// How the page presents a counterclaim the situations raise (row R-prove): "cmm" with cmm=1 (it wins over prove=1: the
// PW1 card is then not mounted at all, CM-D2), "card" with prove=1 alone (the PW1 card, exactly as before), null with
// neither.
export function counterclaimFrame(search: string): "cmm" | "card" | null {
  if (cmmOn(search)) return "cmm";
  return proveOn(search) ? "card" : null;
}
