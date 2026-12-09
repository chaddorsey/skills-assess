// Plan 020, unit PW1 (docs/completion/020-PW1.md): the `prove=1` switch's parsing only (the "Prove me wrong" card,
// features/prove.ts). In no defaults profile for now (defaults.ts; defaults.test.ts lists it among the switches in no
// profile). Without it nothing of the card exists and the page is unchanged.
export const PROVE_PARAM = "prove";
export const proveOn = (search: string): boolean => new URLSearchParams(search).get(PROVE_PARAM) === "1";
