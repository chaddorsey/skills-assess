import type { InquiryType } from "@hazbot/contracts";

// The inquiry type of each page this pass knows (plan "Scope": the drought
// page, rung 1 `a2p3`, and the terrain page, rung 3 `a2p5`; both causal, REQ
// §3 "three inquiry types"). The same keys as facts/pages.ts. A page not
// listed has no inquiry type, and its state has no investigation.
export const INQUIRY_OF_PAGE: { readonly [rung: string]: InquiryType } = {
  a2p3: "causal",
  // Plan 020, unit WF1: the wind page, rung 2 (docs/completion/020-WF1.md). Its target is compared between runs.
  a2p4: "causal",
  a2p5: "causal",
};

export const inquiryOf = (rung: string | null): InquiryType | null => (rung !== null && INQUIRY_OF_PAGE[rung]) || null;
