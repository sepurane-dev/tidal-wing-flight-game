// Sectors, objective routes and the pseudo-3D ground projection.
export const SECTORS = [
  { name: "PINE CREEK", fires: 5, wind: 0, fuel: 100,
    sky: ["#19b8e6", "#8fe8ff", "#e8fbff"], far: "#2e7fa8", hill: "#1d7a52",
    ground: ["#35a852", "#2b9448", "#43b85e", "#27853f"], sun: "#fff3a6", label: "learn the scoop" },
  { name: "EMBER RIDGE", fires: 7, wind: 0.16, fuel: 100,
    sky: ["#1288c9", "#63d2f2", "#dff7ff"], far: "#38618f", hill: "#17684a",
    ground: ["#2f9e4f", "#268a42", "#3cab58", "#1f7a3a"], sun: "#ffedb0", label: "crosswind gusts" },
  { name: "SUNSET CANYON", fires: 9, wind: 0.26, fuel: 108,
    sky: ["#3a6fd8", "#ff9e57", "#ffe3ae"], far: "#6b4a8f", hill: "#8a5a34",
    ground: ["#7fae3f", "#6f9c36", "#93bc4b", "#5f8c2f"], sun: "#ffd166", label: "last light, nine fires" },
];
const LAKE_NAMES = ["LAKE MIRROR", "LAKE AZURE", "LAKE HERON", "LAKE GLASS", "LAKE OTTER"];
const FIRE_NAMES = ["PINE FIRE", "RIDGE FIRE", "CREEK FIRE", "CABIN FIRE", "SUMMIT FIRE", "GORGE FIRE"];

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Route: lake -> fire -> lake -> fire ... -> home runway. One objective is live at a time.
export function buildRoute(sectorIndex, seed) {
  const sector = SECTORS[sectorIndex];
  const rnd = seededRandom(seed * 7919 + sectorIndex * 104729 + 13);
  const route = [];
  let d = 1050;
  for (let i = 0; i < sector.fires; i++) {
    route.push({ type: "lake", name: LAKE_NAMES[i % LAKE_NAMES.length], d, x: (rnd() * 1.1 - 0.55), done: false });
    d += 980 + rnd() * 260;
    route.push({ type: "fire", name: FIRE_NAMES[i % FIRE_NAMES.length] + " " + (i + 1), d, x: (rnd() * 1.24 - 0.62), done: false, hp: 100 });
    d += 980 + rnd() * 260;
  }
  route.push({ type: "runway", name: "HOME STRIP 09", d: d + 350, x: 0, done: false });
  return route;
}

// rel = metres ahead of the aircraft. Returns screen position and perspective scale.
export function project(rel, lateral, playerX, width, horizon) {
  const t = 1 / (1 + Math.max(rel, -120) / 300);          // 1 at the nose, -> 0 far away
  const bend = Math.sin(rel * 0.00055) * 90 * t;           // gentle valley curve
  return {
    x: width / 2 + (lateral - playerX * 0.72) * 980 * Math.pow(t, 1.25) + bend,
    y: horizon + (800 - horizon) * Math.pow(t, 1.55),
    t,
    size: 14 + 330 * Math.pow(t, 1.7),
  };
}

export function gradeFor(score, hull, fuel) {
  const total = score + hull * 22 + fuel * 14;
  if (total >= 15000) return "S";
  if (total >= 11500) return "A";
  if (total >= 8200) return "B";
  if (total >= 5200) return "C";
  return "D";
}
