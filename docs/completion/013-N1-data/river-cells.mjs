// Replicates upstream getRiverData + populateGrid (interpolate=true) over each period's riverdata PNG.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire('/Users/chaddorsey/.hazbot-worktrees/flood-map/package.json');
const { PNG } = require('pngjs');
const UP = '/Users/chaddorsey/Dropbox/dev/hazbot/upstream/flooding-model/src/public/data';
const W = 300, H = 300;
function populateGrid(width, height, image) {
  const arr = []; const ih = image.length, iw = image[0].length;
  const rowStep = (ih - 1) / (height - 1), colStep = (iw - 1) / (width - 1);
  let ri = ih - 1, ra = 0;
  for (let r = 0; r < height; r++) {
    let ci = 0, ca = 0;
    for (let c = 0; c < width; c++) {
      const bl = image[ri][ci];
      const br = ci + 1 < iw ? image[ri][ci + 1] : bl;
      const tl = ri - 1 >= 0 ? image[ri - 1][ci] : bl;
      const tr = ri - 1 >= 0 ? (ci + 1 < iw ? image[ri - 1][ci + 1] : tl) : br;
      arr.push(bl * (1 - ca) * (1 - ra) + br * ca * (1 - ra) + tl * (1 - ca) * ra + tr * ca * ra);
      ca += colStep; if (ca >= 1) { ci += Math.floor(ca); ca -= Math.floor(ca); }
    }
    ra += rowStep; if (ra >= 1) { ri -= Math.floor(ra); ra -= Math.floor(ra); }
  }
  return arr;
}
const out = {};
for (const p of ['past', 'present', 'future']) {
  const f = `${UP}/${p}-maps/${p}_map_riverdata.png`;
  const buf = readFileSync(f); const png = PNG.sync.read(buf);
  const img = []; for (let y = 0; y < png.height; y++) { const row = []; for (let x = 0; x < png.width; x++) row.push(png.data[(y * png.width + x) * 4] < 128 ? 1 : 0); img.push(row); }
  const grid = populateGrid(W, H, img);
  const isRiver = (x, y) => grid[y * W + x] > 0;
  const around = (x, y) => { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isRiver(x + dx, y + dy)) n++; return n; };
  out[p] = { sha1: createHash('sha1').update(buf).digest('hex'), size: [png.width, png.height],
    upstreamCells: [[187, 223], [44, 132], [184, 63]].map(([x, y]) => ({ x, y, isRiver: isRiver(x, y), riverIn3x3: around(x, y) })),
    bridgeCells: [[186, 222], [44, 132], [183, 63]].map(([x, y]) => ({ x, y, isRiver: isRiver(x, y), riverIn3x3: around(x, y) })) };
}
console.log(JSON.stringify(out, null, 1));
