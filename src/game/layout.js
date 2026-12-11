// The battlefield is laid out in "colony space": d is depth from the town
// (small d) out to the wasteland (large d), l is the lateral position along
// the wall. Landscape screens put the town on the left with the horde coming
// from the right; portrait phones put the town at the bottom with the horde
// coming down from the top. Distances are preserved either way, so the
// simulation never needs to know which.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function computeLayout(W, H) {
  const portrait = H >= W;
  const compact = Math.min(W, H) < 560;
  const hud = compact ? 46 : 56;
  const panel = portrait ? (compact ? 86 : 96) : 0;
  const U = clamp(Math.min(W, portrait ? H * 0.62 : H) / 720, 0.74, 1.3);

  const dMin = portrait ? panel : 0;
  const dMax = portrait ? H - hud : W;
  const lMin = portrait ? 0 : hud;
  const lMax = portrait ? W : H;
  const depth = dMax - dMin;

  const wallD = dMin + clamp(depth * (portrait ? 0.38 : 0.36), 200 * U, 560);
  const wallT = 18 * U;

  // Landscape keeps the town clear of the command panel in the bottom-left
  const townLMax = portrait ? lMax : lMax - (compact ? 70 : 128);
  const townLMin = lMin + 18 * U;
  const lMid = (townLMin + townLMax) / 2;
  const half = (townLMax - townLMin) / 2;
  const townDepth = wallD - dMin;

  const toScreen = portrait ? (d, l) => [l, H - d] : (d, l) => [d, l];
  const toColony = portrait ? (x, y) => [H - y, x] : (x, y) => [x, y];

  // Wall segments along the lateral axis, a gate in the middle
  const wallL0 = lMin + 6;
  const wallL1 = lMax - 6;
  const span = wallL1 - wallL0;
  const count = Math.max(5, Math.round(span / (74 * U)));
  const segLen = span / count;
  const segments = Array.from({ length: count }, (_, i) => ({
    i,
    l0: wallL0 + i * segLen,
    l1: wallL0 + (i + 1) * segLen,
    lc: wallL0 + (i + 0.5) * segLen,
    gate: i === Math.floor(count / 2),
  }));

  const at = (fd, fl) => ({ d: dMin + townDepth * fd, l: lMid + half * fl });
  const buildings = [
    { type: "command", ...at(0.36, 0) },
    { type: "cottage", ...at(0.15, -0.62) },
    { type: "cottage", ...at(0.15, 0.62) },
    { type: "cottage", ...at(0.63, -0.66) },
    { type: "cottage", ...at(0.63, 0.66) },
  ];

  return {
    W,
    H,
    portrait,
    compact,
    hud,
    panel,
    U,
    dMin,
    dMax,
    lMin,
    lMax,
    wallD,
    wallT,
    segments,
    segLen,
    lMid,
    half,
    townDepth,
    buildings,
    stationD: wallD - wallT / 2 - 30 * U,
    towerZone: [wallD - 170 * U, wallD - wallT / 2 - 22 * U],
    spawnD: dMax + 24 * U,
    toScreen,
    toColony,
    clamp,
  };
}

export function segmentAt(layout, l) {
  const { segments, segLen } = layout;
  const i = Math.floor((l - segments[0].l0) / segLen);
  return segments[Math.min(segments.length - 1, Math.max(0, i))];
}
