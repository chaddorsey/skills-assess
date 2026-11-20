# U8 — regions.ts (pure region derivation)

Files: `packages/sim-host/src/bridge/regions.ts`, `regions.test.ts`, `fixtures/grid-burnt-block.json`.

## API

```ts
export function deriveRegions(snapshot: CellStateSnapshot): Region[];
export function findRegion(regions: readonly Region[], ref: RegionRef): Region | null;
export const FIRE_STATE = { Unburnt: 0, Burning: 1, Burnt: 2 } as const;
```

- Order of output: burned, burning, zone (ascending), spark, town.
- `burned`/`burning`: 4-neighbour components, largest first, ties by top-left-most cell (row-major); none present means no region.
- `zone`: one per zone index found in `zoneIndex` (`index` = zone index). `spark`/`town`: one single-cell region each, in snapshot order.
- Every region: `cellCount`, inclusive `bounds`, `centroid` (rounded mean; if not in the region, the nearest member cell to the true mean, ties row-major-first), `cells` row-major, `boundary` (cells with a 4-neighbour outside the region or on the grid edge).
- `findRegion`: omitted index = 0; out of range or absent = `null`.
- Pure: only a type import from `@hazbot/contracts`. Iterative flood fill on `Int32Array`; 240x160 test runs well under 100 ms.

## FireState numbers

From `upstream/wildfire-model/src/models/cell.ts` lines 4-8: `Unburnt = 0, Burning = 1, Burnt = 2`.

## Fixture

`fixtures/grid-burnt-block.json`: 24x16; burnt block x 5..9, y 4..8 (25 cells); zone 0 for x<12, zone 1 for x>=12; one spark at (6,6); no towns.

## Test output (`npx vitest run src/bridge/regions.test.ts` in packages/sim-host)

```
 RUN  v5.1.1 .../packages/sim-host

 Test Files  1 passed (1)
      Tests  15 passed (15)
   Start at  01:33:24
   Duration  204ms
```

`npx tsc --noEmit` in packages/sim-host: no output (no errors).

## Failures

None. Note: a spark or town outside the grid is passed through unchanged (no clamping); sparks are expected as cell coordinates per the frozen contract.
