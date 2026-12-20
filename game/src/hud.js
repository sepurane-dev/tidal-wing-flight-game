// Lit instrument HUD, title screen and debrief — readable at thumbnail size.
import { SECTORS } from "./world.js";
import { W, H } from "./render.js";

function pill(ctx, x, y, w, h, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = "center", weight = 900) {
  ctx.font = `${weight} ${size}px Verdana, sans-serif`; ctx.textAlign = align;
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function outlined(ctx, str, x, y, size, color) {
  ctx.font = `900 ${size}px Verdana, sans-serif`; ctx.textAlign = "center";
  ctx.lineWidth = Math.max(5, size / 7); ctx.strokeStyle = "rgba(4,32,48,0.9)";
  ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawHud(ctx, state) {
  const obj = state.route[state.objIndex];
  const rel = obj ? Math.max(Math.round(obj.d - state.player.d), 0) : 0;
  // objective banner
  const verb = !obj ? "SECTOR CLEAR" : obj.type === "lake" ? "SCOOP" : obj.type === "fire" ? "DROP WATER ON" : "LAND AT";
  const hint = !obj ? "" : obj.type === "lake" ? "fly low through the ring" : obj.type === "fire" ? "SPACE over the flames" : "slow, low, centred";
  pill(ctx, W / 2 - 330, 16, 660, 62, "rgba(5,38,58,0.82)");
  text(ctx, `${verb} ${obj ? obj.name : ""}  ·  ${rel} m`, W / 2, 48, 27, "#ffffff");
  text(ctx, hint, W / 2, 70, 15, "#9fe8ff", "center", 700);
  drawCompass(ctx, state);
  // left flight instruments
  const altFt = Math.round(120 + state.player.alt * 2400);
  const gauges = [["ALT", altFt + " ft"], ["SPD", Math.round(state.player.speed) + " kt"], ["HDG", String(Math.round(state.player.heading) % 360).padStart(3, "0") + "°"]];
  gauges.forEach(([label, value], i) => {
    const y = 104 + i * 74;
    pill(ctx, 18, y, 168, 64, "rgba(5,38,58,0.82)");
    text(ctx, label, 40, y + 26, 15, "#9fe8ff", "left", 700);
    text(ctx, value, 40, y + 54, 27, "#ffffff", "left");
    ellipseDot(ctx, 160, y + 32, "#37e08b");
  });
  // right resource bars: fuel, tank, hull
  const bars = [
    ["FUEL", state.fuel, state.fuel < 25 ? "#ff4040" : "#ffb300"],
    ["TANK", state.tank, "#19b8e6"],
    ["HULL", state.hull, state.hull < 35 ? "#ff4040" : "#37e08b"],
  ];
  bars.forEach(([label, value, color], i) => {
    const y = 104 + i * 74;
    pill(ctx, W - 216, y, 198, 64, "rgba(5,38,58,0.82)");
    text(ctx, label, W - 196, y + 26, 15, "#9fe8ff", "left", 700);
    text(ctx, Math.round(value) + "%", W - 40, y + 26, 17, "#ffffff", "right");
    ctx.beginPath(); ctx.roundRect(W - 196, y + 36, 158, 16, 8);
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
    ctx.beginPath(); ctx.roundRect(W - 196, y + 36, 158 * Math.max(Math.min(value, 100), 0) / 100, 16, 8);
    ctx.fillStyle = color; ctx.fill();
  });
  // score + fires + combo, bottom corners
  pill(ctx, 18, H - 84, 252, 66, "rgba(5,38,58,0.82)");
  text(ctx, "SCORE " + state.score.toLocaleString("en-US"), 38, H - 42, 26, "#ffe066", "left");
  pill(ctx, W - 300, H - 84, 282, 66, "rgba(5,38,58,0.82)");
  text(ctx, `FIRES OUT ${state.firesOut}/${SECTORS[state.sector].fires}`, W - 280, H - 50, 22, "#ffffff", "left");
  text(ctx, state.combo > 1 ? `COMBO ×${state.combo}` : SECTORS[state.sector].name, W - 280, H - 26, 15, "#ffb37a", "left", 700);
  // route progress dots
  const total = state.route.length;
  for (let i = 0; i < total; i++) {
    const x = W / 2 - (total - 1) * 17 + i * 34, y = H - 34;
    const o = state.route[i];
    ellipseDot(ctx, x, y, o.done ? "#37e08b" : i === state.objIndex ? "#ffe066" : "rgba(255,255,255,0.45)", i === state.objIndex ? 11 : 8);
  }
  if (state.message && state.time < state.messageUntil) outlined(ctx, state.message, W / 2, 178, 40, "#ffe066");
  for (const pop of state.popups) {
    const a = Math.max(1 - (state.time - pop.born) / 1.4, 0);
    ctx.globalAlpha = a; outlined(ctx, pop.text, pop.x, pop.y - (state.time - pop.born) * 46, 30, pop.color); ctx.globalAlpha = 1;
  }
  if (state.paused) { ctx.fillStyle = "rgba(4,24,40,0.55)"; ctx.fillRect(0, 0, W, H); outlined(ctx, "PAUSED — P to fly", W / 2, H / 2, 52, "#ffffff"); }
}

function ellipseDot(ctx, x, y, color, r = 6) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(4,32,48,0.8)"; ctx.stroke();
}

function drawCompass(ctx, state) {
  pill(ctx, W / 2 - 210, 88, 420, 40, "rgba(5,38,58,0.72)");
  const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  for (let deg = -60; deg <= 60; deg += 15) {
    const h = ((Math.round(state.player.heading / 15) * 15 + deg) % 360 + 360) % 360;
    const x = W / 2 + deg * 3.1;
    if (names[h]) text(ctx, names[h], x, 115, 19, h === 0 ? "#ffe066" : "#ffffff");
    else { ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fillRect(x - 1, 104, 2, 12); }
  }
  poly(ctx, [[W / 2 - 9, 88], [W / 2 + 9, 88], [W / 2, 102]], "#ffe066");
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawMenu(ctx, state) {
  outlined(ctx, "TIDAL WING", W / 2, 128, 104, "#ffe066");
  outlined(ctx, "scoop the lake · drown the fireline · land home", W / 2, 172, 30, "#ffffff");
  SECTORS.forEach((sector, i) => {
    const x = 150 + i * 345, y = 560, chosen = state.sector === i;
    pill(ctx, x, y, 315, 128, chosen ? "rgba(215,38,61,0.92)" : "rgba(5,38,58,0.85)");
    text(ctx, `${i + 1}  ${sector.name}`, x + 157, y + 42, 25, "#ffffff");
    text(ctx, `${sector.fires} wildfires · ${sector.label}`, x + 157, y + 76, 16, "#ffe9b0", "center", 700);
    const best = state.best[i];
    text(ctx, best ? `best ${best.toLocaleString("en-US")}` : "not flown yet", x + 157, y + 106, 15, "#9fe8ff", "center", 700);
  });
  outlined(ctx, "ENTER — take off", W / 2, 748, 34, "#ffffff");
  pill(ctx, W / 2 - 430, 196, 860, 44, "rgba(5,38,58,0.78)");
  text(ctx, "←→ steer · ↑↓ climb/dive · SPACE drop water · SHIFT boost · B brake · mouse steers", W / 2, 225, 19, "#ffffff", "center", 700);
}

export function drawDebrief(ctx, state) {
  ctx.fillStyle = "rgba(4,24,40,0.62)"; ctx.fillRect(0, 0, W, H);
  const won = state.endReason === "landed";
  outlined(ctx, won ? "FIRELINE HELD" : state.endReason === "fuel" ? "OUT OF FUEL" : "HULL LOST", W / 2, 210, 76, won ? "#37e08b" : "#ff7a5c");
  outlined(ctx, `${SECTORS[state.sector].name} · ${state.firesOut}/${SECTORS[state.sector].fires} fires out`, W / 2, 262, 30, "#ffffff");
  pill(ctx, W / 2 - 260, 300, 520, 240, "rgba(5,38,58,0.9)");
  const rows = [["SCORE", state.score.toLocaleString("en-US")], ["HULL", Math.round(state.hull) + "%"],
    ["FUEL LEFT", Math.round(state.fuel) + "%"], ["TIME", Math.floor(state.elapsed / 60) + ":" + String(Math.floor(state.elapsed % 60)).padStart(2, "0")]];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 210, 356 + i * 48, 22, "#9fe8ff", "left", 700);
    text(ctx, v, W / 2 + 210, 356 + i * 48, 28, "#ffffff", "right");
  });
  // grade stamp
  ctx.save(); ctx.translate(W / 2 + 330, 390); ctx.rotate(-0.18);
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.lineWidth = 8; ctx.strokeStyle = "#ffe066"; ctx.stroke();
  text(ctx, state.grade, 0, 34, 92, "#ffe066"); ctx.restore();
  outlined(ctx, "R — fly it again · ESC — sectors", W / 2, 640, 32, "#ffffff");
}
