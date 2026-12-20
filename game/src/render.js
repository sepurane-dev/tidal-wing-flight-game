// Scene rendering: valley, lake, wildfire, runway and the big yellow water bomber.
import { SECTORS, project, seededRandom } from "./world.js";

export const W = 1280, H = 800, HORIZON = 332;

function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function ring(ctx, x, y, rx, ry, stroke, width) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
}

export function drawSkyAndValley(ctx, state) {
  const sector = SECTORS[state.sector];
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, sector.sky[0]); sky.addColorStop(0.62, sector.sky[1]); sky.addColorStop(1, sector.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun with halo
  const sunX = state.sector === 2 ? 1010 : 1085, sunY = state.sector === 2 ? 205 : 108;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, "rgba(255,244,180,0.95)"); halo.addColorStop(0.25, "rgba(255,230,150,0.45)"); halo.addColorStop(1, "rgba(255,230,150,0)");
  ctx.fillStyle = halo; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ellipse(ctx, sunX, sunY, 44, 44, sector.sun);
  // clouds drifting with distance travelled
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 317 + 90 - state.player.d * 0.06) % 1500 + 1500) % 1500 - 110;
    const cy = 52 + (i % 4) * 52, s = 0.7 + (i % 3) * 0.35;
    ellipse(ctx, cx, cy, 74 * s, 24 * s, "rgba(255,255,255,0.92)");
    ellipse(ctx, cx + 44 * s, cy + 6, 52 * s, 19 * s, "rgba(255,255,255,0.88)");
    ellipse(ctx, cx - 48 * s, cy + 8, 46 * s, 16 * s, "rgba(255,255,255,0.85)");
  }
  // two mountain layers
  for (const [base, amp, color, speed] of [[HORIZON, 150, sector.far, 0.012], [HORIZON + 26, 96, sector.hill, 0.03]]) {
    ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 64) {
      const n = Math.sin((x + state.player.d * speed) * 0.011) * 0.6 + Math.sin((x + state.player.d * speed) * 0.027 + 2) * 0.4;
      ctx.lineTo(x, base - amp * (0.45 + 0.55 * Math.abs(n)));
    }
    ctx.lineTo(W, base); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  // snow caps on the far layer
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 7; i++) {
    const x = ((i * 263 + 130 - state.player.d * 0.012) % 1400 + 1400) % 1400 - 60;
    poly(ctx, [[x - 34, HORIZON - 118], [x, HORIZON - 152], [x + 34, HORIZON - 118], [x + 12, HORIZON - 128], [x, HORIZON - 116], [x - 14, HORIZON - 130]], "rgba(255,255,255,0.85)");
  }
  drawGroundBands(ctx, state, sector);
}

function drawGroundBands(ctx, state, sector) {
  ctx.fillStyle = sector.ground[3]; ctx.fillRect(0, HORIZON + 18, W, H - HORIZON);
  const seg = 130, bands = 20;
  const start = Math.floor(state.player.d / seg) * seg;
  for (let i = bands; i >= 0; i--) {
    const d0 = start + i * seg, d1 = d0 + seg;
    const a = project(d0 - state.player.d, 0, state.player.x, W, HORIZON);
    const b = project(d1 - state.player.d, 0, state.player.x, W, HORIZON);
    const wa = 260 + 1500 * Math.pow(a.t, 1.2), wb = 260 + 1500 * Math.pow(b.t, 1.2);
    poly(ctx, [[a.x - wa, a.y], [a.x + wa, a.y], [b.x + wb, b.y], [b.x - wb, b.y]],
      sector.ground[Math.abs(Math.floor(d0 / seg)) % sector.ground.length]);
    // river ribbon snaking down the valley
    const ra = project(d0 - state.player.d, Math.sin(d0 * 0.0011) * 0.95 - 0.25, state.player.x, W, HORIZON);
    const rb = project(d1 - state.player.d, Math.sin(d1 * 0.0011) * 0.95 - 0.25, state.player.x, W, HORIZON);
    ctx.strokeStyle = "rgba(64,196,255,0.85)"; ctx.lineWidth = 4 + 46 * a.t; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(rb.x, rb.y); ctx.lineTo(ra.x, ra.y); ctx.stroke();
  }
  drawForest(ctx, state);
}

function drawPine(ctx, x, y, s, tone) {
  ctx.fillStyle = "#5a3a22"; ctx.fillRect(x - s * 0.05, y - s * 0.22, s * 0.1, s * 0.22);
  for (let k = 0; k < 3; k++) {
    const wdt = s * (0.52 - k * 0.13), top = y - s * (0.35 + k * 0.3);
    poly(ctx, [[x - wdt / 2, top + s * 0.34], [x, top], [x + wdt / 2, top + s * 0.34]], tone);
  }
}

function drawForest(ctx, state) {
  const seg = 130, start = Math.floor(state.player.d / seg) * seg;
  const trees = [];
  for (let i = 16; i >= 0; i--) {
    const d0 = start + i * seg;
    const rnd = seededRandom(Math.floor(d0 / seg) * 31 + 7);
    for (let j = 0; j < 7; j++) {
      const lateral = (rnd() * 2 - 1) * 1.55;
      if (Math.abs(lateral) < 0.18) continue;
      const rel = d0 + rnd() * seg - state.player.d;
      if (rel < -60) continue;
      const p = project(rel, lateral, state.player.x, W, HORIZON);
      trees.push({ x: p.x, y: p.y, s: 26 + 190 * Math.pow(p.t, 1.6), tone: ["#14532d", "#1b6b3a", "#0f4a28"][j % 3] });
    }
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) if (t.x > -80 && t.x < W + 80) drawPine(ctx, t.x, t.y, t.s, t.tone);
}

export function drawObjective(ctx, state) {
  const obj = state.route[state.objIndex];
  if (!obj) return;
  const rel = obj.d - state.player.d;
  if (rel < -220 || rel > 2600) return;
  const p = project(rel, obj.x, state.player.x, W, HORIZON);
  const pulse = 1 + Math.sin(state.time * 4) * 0.05;
  if (obj.type === "lake") drawLake(ctx, p, pulse, state);
  else if (obj.type === "fire") drawWildfire(ctx, p, pulse, state);
  else drawRunway(ctx, p, state);
  // beacon pillar + label so the goal reads at thumbnail size
  const labelY = Math.max(p.y - p.size * 1.15, 118);
  const grad = ctx.createLinearGradient(0, labelY, 0, p.y);
  const col = obj.type === "fire" ? "255,90,0" : obj.type === "lake" ? "0,170,255" : "0,220,120";
  grad.addColorStop(0, `rgba(${col},0)`); grad.addColorStop(1, `rgba(${col},0.4)`);
  ctx.fillStyle = grad;
  ctx.fillRect(p.x - 3 - 26 * p.t, labelY, 6 + 52 * p.t, p.y - labelY);
  ctx.font = `900 ${Math.max(19, 30 * p.t + 12)}px Verdana, sans-serif`;
  ctx.textAlign = "center";
  const text = obj.type === "lake" ? "▼ SCOOP HERE" : obj.type === "fire" ? "▼ DROP WATER" : "▼ LAND HERE";
  ctx.lineWidth = 6; ctx.strokeStyle = "rgba(4,32,48,0.85)";
  ctx.strokeText(text, p.x, labelY - 8); ctx.fillStyle = "#ffffff"; ctx.fillText(text, p.x, labelY - 8);
}

function drawLake(ctx, p, pulse, state) {
  const rx = p.size * 1.85, ry = p.size * 0.46;
  ellipse(ctx, p.x, p.y, rx * 1.06, ry * 1.14, "#e8d9a0");            // sandy shore
  const water = ctx.createRadialGradient(p.x, p.y - ry * 0.3, 6, p.x, p.y, rx);
  water.addColorStop(0, "#7fe7ff"); water.addColorStop(0.55, "#19b8e6"); water.addColorStop(1, "#0877b8");
  ellipse(ctx, p.x, p.y, rx, ry, water);
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = Math.max(2, 5 * p.t);
  for (let i = 0; i < 4; i++) {
    const yy = p.y - ry * 0.45 + i * ry * 0.3, off = Math.sin(state.time * 2 + i * 2) * rx * 0.08;
    ctx.beginPath(); ctx.moveTo(p.x - rx * 0.55 + off, yy); ctx.lineTo(p.x + rx * 0.4 + off, yy); ctx.stroke();
  }
  ring(ctx, p.x, p.y, rx * 0.72 * pulse, ry * 0.72 * pulse, "#ffffff", Math.max(3, 9 * p.t));
  ring(ctx, p.x, p.y, rx * 0.72 * pulse, ry * 0.72 * pulse, "#00a8ff", Math.max(2, 5 * p.t));
}

function drawWildfire(ctx, p, pulse, state) {
  const rx = p.size * 1.95, ry = p.size * 0.44;
  ellipse(ctx, p.x, p.y, rx * 1.08, ry * 1.15, "#3a2417");           // scorched earth
  ellipse(ctx, p.x, p.y, rx, ry, "#5a2d12");
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, rx * 1.25);
  glow.addColorStop(0, "rgba(255,160,0,0.75)"); glow.addColorStop(1, "rgba(255,80,0,0)");
  ellipse(ctx, p.x, p.y - ry * 0.4, rx * 1.25, ry * 1.5, glow);
  // smoke column
  for (let i = 0; i < 7; i++) {
    const rise = ((state.time * 26 + i * 34) % 240) * (0.35 + p.t);
    const sx = p.x + Math.sin(state.time * 0.9 + i * 1.7) * rx * 0.16 + rise * 0.22;
    ellipse(ctx, sx, p.y - ry - rise, (16 + rise * 0.16) * (0.4 + p.t), (12 + rise * 0.12) * (0.4 + p.t),
      `rgba(70,64,72,${0.5 - rise / 620})`);
  }
  // flame tongues
  const rnd = seededRandom(4242);
  for (let i = 0; i < 26; i++) {
    const fx = p.x + (rnd() * 2 - 1) * rx * 0.82;
    const fy = p.y + (rnd() * 2 - 1) * ry * 0.62;
    const fh = p.size * (0.5 + rnd() * 0.72) * (1 + Math.sin(state.time * 9 + i * 2.4) * 0.18);
    const fw = fh * 0.34;
    poly(ctx, [[fx - fw, fy], [fx, fy - fh], [fx + fw, fy]], i % 3 ? "#ff6a00" : "#e63c00");
    poly(ctx, [[fx - fw * 0.55, fy], [fx, fy - fh * 0.66], [fx + fw * 0.55, fy]], "#ffb300");
    poly(ctx, [[fx - fw * 0.26, fy], [fx, fy - fh * 0.4], [fx + fw * 0.26, fy]], "#fff3a6");
  }
  // burnt pines silhouettes
  for (let i = 0; i < 6; i++) drawPine(ctx, p.x + (i - 2.5) * rx * 0.34, p.y + ry * 0.5, p.size * 0.5, "#241611");
  ring(ctx, p.x, p.y, rx * 0.8 * pulse, ry * 0.85 * pulse, "#ffffff", Math.max(3, 9 * p.t));
  ring(ctx, p.x, p.y, rx * 0.8 * pulse, ry * 0.85 * pulse, "#ff5500", Math.max(2, 5 * p.t));
}

function drawRunway(ctx, p, state) {
  const wNear = p.size * 1.15, wFar = p.size * 0.34, len = p.size * 1.5;
  poly(ctx, [[p.x - wNear, p.y + len * 0.3], [p.x + wNear, p.y + len * 0.3], [p.x + wFar, p.y - len], [p.x - wFar, p.y - len]], "#39424e");
  poly(ctx, [[p.x - wNear * 0.92, p.y + len * 0.3], [p.x + wNear * 0.92, p.y + len * 0.3], [p.x + wFar * 0.9, p.y - len], [p.x - wFar * 0.9, p.y - len]], "#4a5563");
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 6; i++) {                                        // centreline dashes
    const t = i / 6, y = p.y + len * 0.24 - t * len * 1.18, wdt = (1 - t * 0.7) * p.size * 0.07;
    ctx.fillRect(p.x - wdt / 2, y, wdt, len * 0.1 * (1 - t * 0.5));
  }
  for (let i = -3; i <= 3; i++) if (i)                                 // threshold piano keys
    ctx.fillRect(p.x + i * wNear * 0.24 - wNear * 0.07, p.y + len * 0.12, wNear * 0.14, len * 0.16);
  for (let i = 0; i < 5; i++) {                                        // edge + PAPI lights
    const t = i / 4, y = p.y + len * 0.28 - t * len * 1.26, xoff = wNear * (1 - t * 0.68);
    ellipse(ctx, p.x - xoff, y, 4 + 6 * p.t, 4 + 6 * p.t, "#ffe27a");
    ellipse(ctx, p.x + xoff, y, 4 + 6 * p.t, 4 + 6 * p.t, "#ffe27a");
  }
  ellipse(ctx, p.x - wNear * 1.18, p.y + len * 0.1, 7, 7, "#ff4040");
  ellipse(ctx, p.x - wNear * 1.18, p.y - len * 0.12, 7, 7, "#ffffff");
  // hangar + windsock beside the strip
  const hx = p.x + wNear * 1.7, hy = p.y + len * 0.18, hs = p.size * 0.5;
  poly(ctx, [[hx - hs, hy], [hx - hs, hy - hs * 0.55], [hx, hy - hs * 0.9], [hx + hs, hy - hs * 0.55], [hx + hs, hy]], "#c8452c");
  ctx.fillStyle = "#7a2716"; ctx.fillRect(hx - hs * 0.55, hy - hs * 0.5, hs * 1.1, hs * 0.5);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x - wNear * 1.55, p.y + len * 0.2); ctx.lineTo(p.x - wNear * 1.55, p.y - len * 0.35); ctx.stroke();
  poly(ctx, [[p.x - wNear * 1.55, p.y - len * 0.35], [p.x - wNear * 1.55 + 52 * p.t + 18, p.y - len * 0.3], [p.x - wNear * 1.55, p.y - len * 0.22]], "#ff7a1a");
  void state;
}

// The hero: a huge yellow-and-red twin-prop water bomber, seen from behind-above.
export function drawWaterBomber(ctx, state) {
  const px = W / 2 + state.player.x * 130;
  const py = 648 - state.player.alt * 250 + Math.sin(state.time * 2.1) * 5;
  const bank = state.player.bank;
  ctx.save(); ctx.translate(px, py); ctx.rotate(bank);
  const S = 0.9;
  ctx.scale(S, S);
  // soft shadow handled by caller; prop blur discs first
  for (const side of [-1, 1]) {
    const ex = side * 205, ey = -38;
    ellipse(ctx, ex, ey, 30, 96, "rgba(30,40,55,0.30)");
    ring(ctx, ex, ey, 30, 96, "rgba(255,255,255,0.35)", 3);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(state.time * 34 + side);
    ctx.fillStyle = "rgba(20,26,36,0.38)";
    ctx.fillRect(-6, -92, 12, 184);
    ctx.restore();
    ellipse(ctx, ex, ey, 17, 17, "#d7263d");
    ellipse(ctx, ex - 5, ey - 5, 6, 6, "#ffb3c0");
  }
  // main wing, swept slightly, red tips
  poly(ctx, [[-352, 6], [-120, -52], [120, -52], [352, 6], [330, 42], [110, -8], [-110, -8], [-330, 42]], "#ffc400");
  poly(ctx, [[-352, 6], [-292, -8], [-282, 34], [-330, 42]], "#d7263d");
  poly(ctx, [[352, 6], [292, -8], [282, 34], [330, 42]], "#d7263d");
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(-330, -2, 660, 7);
  // engine nacelles
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 205, -6, 40, 58, "#f5a300");
    ellipse(ctx, side * 205, -34, 34, 30, "#ffc400");
    ellipse(ctx, side * 205, -54, 21, 15, "#26313f");
    ellipse(ctx, side * 198, -58, 8, 6, "#7fe7ff");
    ctx.fillStyle = "#26313f"; ctx.fillRect(side * 205 - 18, 34, 36, 12);
  }
  // hull fuselage (boat hull for scooping), nose far and tapered, tail near
  const hull = ctx.createLinearGradient(-90, 0, 90, 0);
  hull.addColorStop(0, "#e08900"); hull.addColorStop(0.32, "#ffc400"); hull.addColorStop(0.55, "#ffe066"); hull.addColorStop(1, "#e08900");
  ctx.beginPath();
  ctx.moveTo(-44, -128); ctx.quadraticCurveTo(0, -156, 44, -128);
  ctx.quadraticCurveTo(78, -44, 84, 52); ctx.quadraticCurveTo(80, 132, 0, 152);
  ctx.quadraticCurveTo(-80, 132, -84, 52); ctx.quadraticCurveTo(-78, -44, -44, -128);
  ctx.closePath(); ctx.fillStyle = hull; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(120,60,0,0.45)"; ctx.stroke();
  // red cheatline + white belly step
  poly(ctx, [[-78, 2], [78, 2], [82, 42], [-82, 42]], "#d7263d");
  poly(ctx, [[-66, 96], [66, 96], [46, 140], [0, 152], [-46, 140]], "#fff7e0");
  // cockpit glass, small and far
  poly(ctx, [[-38, -116], [38, -116], [46, -80], [-46, -80]], "#123a52");
  poly(ctx, [[-33, -112], [-5, -112], [-10, -85], [-39, -85]], "#7fe7ff");
  poly(ctx, [[5, -112], [33, -112], [39, -85], [2, -85]], "#4fc9e8");
  ctx.fillStyle = "#0b2233"; ctx.fillRect(-3, -116, 6, 36);
  for (let i = 0; i < 3; i++) {
    ellipse(ctx, -62, -52 + i * 24, 7, 9, "#123a52");
    ellipse(ctx, 62, -52 + i * 24, 7, 9, "#123a52");
  }
  ctx.font = "900 21px Verdana, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff"; ctx.fillText("TIDAL", -48, 32); ctx.fillText("WING", 50, 32);
  // tailplane + tall red fin with wave logo, nearest the camera
  poly(ctx, [[-150, 124], [-34, 98], [34, 98], [150, 124], [132, 150], [-132, 150]], "#ffc400");
  poly(ctx, [[-150, 124], [-112, 112], [-108, 146], [-132, 150]], "#d7263d");
  poly(ctx, [[150, 124], [112, 112], [108, 146], [132, 150]], "#d7263d");
  poly(ctx, [[-15, 152], [-9, 44], [24, 22], [38, 152]], "#d7263d");
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-3, 96); ctx.quadraticCurveTo(11, 74, 25, 96); ctx.quadraticCurveTo(33, 108, 36, 96); ctx.stroke();
  ctx.font = "900 17px Verdana, sans-serif"; ctx.fillStyle = "#7a2716";
  ctx.fillText("09", 12, 138);
  // sponson floats
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 108, 82, 19, 40, "#d7263d");
    ellipse(ctx, side * 102, 62, 9, 18, "#ff8fa3");
    ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(side * 72, 48); ctx.lineTo(side * 104, 70); ctx.stroke();
  }
  // scoop probes / drop doors state
  if (state.scoopFx > 0) {
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 6;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * 26, 132); ctx.lineTo(side * 44, 176); ctx.stroke(); }
  }
  if (state.dropFx > 0) {
    ctx.fillStyle = "#26313f"; ctx.fillRect(-40, 128, 80, 16);
  }
  ctx.restore();
  return { x: px, y: py };
}

export function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const a = Math.max(pt.life / pt.maxLife, 0);
    if (pt.kind === "water") {
      ctx.strokeStyle = `rgba(90,200,255,${0.85 * a})`; ctx.lineWidth = pt.size;
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + pt.vx * 0.05, pt.y + pt.vy * 0.05); ctx.stroke();
    } else if (pt.kind === "spray") {
      ellipse(ctx, pt.x, pt.y, pt.size, pt.size * 0.7, `rgba(255,255,255,${0.8 * a})`);
    } else if (pt.kind === "steam") {
      ellipse(ctx, pt.x, pt.y, pt.size, pt.size * 0.75, `rgba(245,250,255,${0.65 * a})`);
    } else if (pt.kind === "spark") {
      ellipse(ctx, pt.x, pt.y, pt.size, pt.size, `rgba(255,170,0,${a})`);
    }
  }
}

export function drawAircraftShadow(ctx, state) {
  const x = W / 2 + state.player.x * 210;
  const y = 742 - state.player.alt * 60;
  const s = 1.15 - state.player.alt * 0.45;
  ellipse(ctx, x, y, 300 * s, 34 * s, "rgba(8,40,24,0.30)");
  ellipse(ctx, x, y, 90 * s, 52 * s, "rgba(8,40,24,0.30)");
}
