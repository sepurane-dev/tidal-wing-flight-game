// TIDAL WING — a water-bomber flight game: scoop, climb, drop, land.
import { SECTORS, buildRoute, gradeFor } from "./world.js";
import { W, H, drawSkyAndValley, drawObjective, drawWaterBomber, drawParticles, drawAircraftShadow } from "./render.js";
import { drawHud, drawMenu, drawDebrief } from "./hud.js";
import { CockpitAudio } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const audio = new CockpitAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot");

const state = {
  mode: "menu", sector: 0, route: [], objIndex: 0,
  player: { x: 0, alt: 0.55, speed: 118, heading: 42, bank: 0, d: 0 },
  fuel: 100, hull: 100, tank: 0, score: 0, combo: 1, firesOut: 0,
  time: 0, elapsed: 0, particles: [], popups: [], message: "", messageUntil: 0,
  scoopFx: 0, dropFx: 0, shake: 0, paused: false, endReason: "", grade: "D",
  best: [0, 0, 0], keys: new Set(), mouse: null, sprayTimer: 0,
};
try { state.best = JSON.parse(localStorage.getItem("tidal-wing-best") || "[0,0,0]"); } catch { /* fresh pilot */ }

function startSector(index) {
  state.sector = index;
  state.route = buildRoute(index, seed);
  state.objIndex = 0;
  state.player = { x: 0, alt: 0.55, speed: 118, heading: 42, bank: 0, d: 0 };
  state.fuel = SECTORS[index].fuel; state.hull = 100; state.tank = 0;
  state.score = 0; state.combo = 1; state.firesOut = 0; state.elapsed = 0;
  state.particles = []; state.popups = []; state.paused = false; state.endReason = "";
  state.mode = "play";
  say(SECTORS[index].name + " — SCOOP FIRST", 2.6);
}
function say(message, seconds) { state.message = message; state.messageUntil = state.time + seconds; }
function popup(text, x, y, color) { state.popups.push({ text, x, y, color, born: state.time }); }
function objective() { return state.route[state.objIndex]; }

function dropWater() {
  if (state.mode !== "play" || state.paused) return;
  const obj = objective();
  if (state.tank < 40) { say("TANK EMPTY — SCOOP A LAKE", 1.6); return; }
  const load = state.tank; state.tank = 0; state.dropFx = 0.9;
  audio.splash();
  for (let i = 0; i < 90; i++) {
    state.particles.push({ kind: "water", x: W / 2 + state.player.x * 130 + (Math.random() * 2 - 1) * 90,
      y: 640 - state.player.alt * 250 + Math.random() * 30, vx: (Math.random() * 2 - 1) * 60,
      vy: 320 + Math.random() * 260, size: 3 + Math.random() * 5, life: 0.9, maxLife: 0.9 });
  }
  if (!obj || obj.type !== "fire") { say("WATER AWAY — NO FIRE THERE", 1.6); state.combo = 1; return; }
  const rel = obj.d - state.player.d, dx = Math.abs(state.player.x - obj.x);
  const lead = state.player.speed * 0.55;                       // water keeps your airspeed: drop early
  const err = Math.abs(rel - lead) / 320 + dx * 1.5 + Math.max(state.player.alt - 0.62, 0);
  if (err < 0.85) {
    obj.done = true; state.firesOut++;
    const points = Math.round((900 + load * 6) * state.combo * (1.25 - err * 0.5));
    state.score += points;
    popup("FIRE OUT +" + points.toLocaleString("en-US"), W / 2, 300, "#37e08b");
    say(err < 0.3 ? "DIRECT HIT ON THE FLAMES" : "FIRE DROWNED", 2);
    state.combo = Math.min(state.combo + 1, 9);
    for (let i = 0; i < 46; i++) state.particles.push({ kind: "steam", x: W / 2 + (Math.random() * 2 - 1) * 230,
      y: 520 + Math.random() * 90, vx: 0, vy: -60 - Math.random() * 90, size: 22 + Math.random() * 40, life: 1.6, maxLife: 1.6 });
    audio.chime();
    state.objIndex++;
  } else {
    say(rel > lead ? "DROPPED SHORT — LEAD THE FIRE" : "OVERSHOT — BRAKE AND DROP EARLY", 2);
    state.combo = 1;
  }
}

function update(dt) {
  state.time += dt;
  state.scoopFx = Math.max(state.scoopFx - dt, 0);
  state.dropFx = Math.max(state.dropFx - dt, 0);
  state.shake = Math.max(state.shake - dt * 2.2, 0);
  for (const pt of state.particles) { pt.life -= dt; pt.x += (pt.vx || 0) * dt; pt.y += (pt.vy || 0) * dt; if (pt.kind === "water") pt.vy += 500 * dt; }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  state.popups = state.popups.filter((p) => state.time - p.born < 1.5);
  if (state.mode !== "play" || state.paused) { audio.setEngine(state.player.speed, false); return; }
  state.elapsed += dt;
  const p = state.player, keys = state.keys;
  let steer = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
  let climb = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0);
  if (state.mouse) {
    steer += Math.max(-1, Math.min(1, (state.mouse.x - 0.5) * 2.4 - p.x));
    climb += Math.max(-1, Math.min(1, (0.62 - state.mouse.y) * 2.2 - (p.alt - 0.5)));
  }
  const wind = SECTORS[state.sector].wind * Math.sin(state.time * 0.7);
  p.bank += ((Math.max(-1, Math.min(1, steer)) * 0.42) - p.bank) * Math.min(dt * 6, 1);
  p.x = Math.max(-1.15, Math.min(1.15, p.x + (steer * 0.85 + wind) * dt));
  p.alt = Math.max(0.04, Math.min(1, p.alt + climb * 0.42 * dt));
  p.heading = (p.heading + steer * 26 * dt + 360) % 360;
  const targetSpeed = keys.has("shift") ? 176 : keys.has("b") ? 82 : 122 - climb * 14;
  p.speed += (targetSpeed - p.speed) * Math.min(dt * 1.6, 1);
  p.d += p.speed * 0.92 * dt;
  state.fuel -= dt * (keys.has("shift") ? 1.05 : 0.52);
  audio.setEngine(p.speed, true);

  const obj = objective();
  if (obj) {
    const rel = obj.d - p.d, dx = Math.abs(p.x - obj.x);
    if (obj.type === "lake" && Math.abs(rel) < 230 && dx < 0.42 && p.alt < 0.34) {
      const before = state.tank;
      state.tank = Math.min(100, state.tank + 62 * dt);
      state.scoopFx = 0.25; state.shake = Math.max(state.shake, 0.18);
      state.sprayTimer -= dt;
      if (state.sprayTimer <= 0) { audio.spray(); state.sprayTimer = 0.22; }
      for (let i = 0; i < 5; i++) state.particles.push({ kind: "spray", x: W / 2 + p.x * 130 + (Math.random() * 2 - 1) * 210,
        y: 700 - p.alt * 250, vx: (Math.random() * 2 - 1) * 260, vy: -40 - Math.random() * 130,
        size: 8 + Math.random() * 20, life: 0.7, maxLife: 0.7 });
      if (before < 100 && state.tank >= 100) { say("TANK FULL — CLIMB TO THE FIRE", 2); state.score += 250 * state.combo; }
    }
    if (obj.type === "lake" && rel < -260) {
      if (state.tank >= 40) { obj.done = true; state.objIndex++; say("SCOOPED ENOUGH — TO THE FIRE", 1.8); }
      else { obj.d = p.d + 1500; obj.x = Math.max(-0.6, Math.min(0.6, -obj.x)); state.combo = 1; say("MISSED THE LAKE — CIRCLING BACK", 2); p.heading = (p.heading + 180) % 360; }
    }
    if (obj.type === "fire") {
      if (rel < 340 && rel > -120 && p.alt < 0.3) {           // heat + smoke punish a low pass
        state.hull -= dt * 7; state.shake = Math.max(state.shake, 0.5);
        if (Math.random() < dt * 8) popup("HEAT!", W / 2 + 190, 430, "#ff7a5c");
      }
      if (rel < -420) { obj.d = p.d + 1600; state.combo = 1; say("FIRE SPREADS — CIRCLING BACK", 2); p.heading = (p.heading + 180) % 360; }
    }
    if (obj.type === "runway" && rel < 90) {
      if (dx < 0.3 && p.alt < 0.34 && p.speed < 128) return finish("landed");
      obj.d = p.d + 1700; state.hull -= 6; state.shake = 0.8;
      say(p.speed >= 128 ? "TOO HOT — GO AROUND, BRAKE WITH B" : "GO AROUND — LOW, SLOW, CENTRED", 2.4);
    }
  }
  if (p.alt <= 0.05 && (!obj || obj.type !== "lake")) { state.hull -= dt * 16; state.shake = Math.max(state.shake, 0.6); }
  if (state.fuel <= 0) return finish("fuel");
  if (state.hull <= 0) return finish("hull");
}

function finish(reason) {
  state.mode = "end"; state.endReason = reason;
  if (reason === "landed") state.score += Math.round(state.hull * 18 + state.fuel * 12);
  state.grade = gradeFor(state.score, Math.max(state.hull, 0), Math.max(state.fuel, 0));
  if (state.score > (state.best[state.sector] || 0)) {
    state.best[state.sector] = state.score;
    try { localStorage.setItem("tidal-wing-best", JSON.stringify(state.best)); } catch { /* private mode */ }
  }
  audio.setEngine(0, false);
  if (reason === "landed") audio.chime(); else audio.burst(0.7, 220, 0.5);
}

function draw() {
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() * 2 - 1) * state.shake * 9, (Math.random() * 2 - 1) * state.shake * 7);
  drawSkyAndValley(ctx, state);
  if (state.mode !== "menu") drawObjective(ctx, state);
  drawAircraftShadow(ctx, state);
  drawParticles(ctx, state);
  drawWaterBomber(ctx, state);
  ctx.restore();
  if (state.mode === "menu") drawMenu(ctx, state);
  else { drawHud(ctx, state); if (state.mode === "end") drawDebrief(ctx, state); }
}

// Deterministic screenshot states: ?shot=cover|scoop|runway|menu&seed=7
function applyShot(name) {
  state.time = 12.4;
  if (name === "menu") { state.sector = 0; state.route = buildRoute(0, seed); state.objIndex = 1; state.mode = "menu"; return; }
  if (name === "runway") {
    startSector(2); state.objIndex = state.route.length - 1;
    const obj = objective(); state.player.d = obj.d - 560; state.player.x = 0.05; state.player.alt = 0.3;
    state.player.speed = 104; state.player.heading = 90; state.tank = 0; state.fuel = 46; state.hull = 88;
    state.firesOut = 9; state.score = 12480; state.combo = 6;
    state.route.forEach((o, i) => { o.done = i < state.objIndex; });
    say("FINAL — HOME STRIP 09", 99); return;
  }
  startSector(name === "scoop" ? 0 : 1);
  if (name === "scoop") {
    const obj = objective(); state.player.d = obj.d - 520; state.player.x = obj.x - 0.52; state.player.alt = 0.16;
    state.player.speed = 112; state.tank = 64; state.fuel = 92; state.score = 1750; state.scoopFx = 1;
    for (let i = 0; i < 70; i++) state.particles.push({ kind: "spray", x: W / 2 + (Math.random() * 2 - 1) * 330,
      y: 640 + Math.random() * 110, vx: 0, vy: 0, size: 9 + Math.random() * 26, life: 9, maxLife: 9 });
    say("SCOOPING — TANK FILLING", 99); return;
  }
  // cover: the drop, mid-curtain over the flames
  state.objIndex = 3; const obj = objective();
  state.player.d = obj.d - 640; state.player.x = obj.x - 0.58; state.player.alt = 0.52;
  state.player.speed = 128; state.player.bank = -0.1; state.tank = 0; state.fuel = 78; state.hull = 94;
  state.firesOut = 1; state.score = 4860; state.combo = 4; state.dropFx = 1;
  state.route.forEach((o, i) => { o.done = i < 3; });
  for (let i = 0; i < 210; i++) {
    const t = Math.random();
    state.particles.push({ kind: "water", x: W / 2 + state.player.x * 130 + t * 230 + (Math.random() * 2 - 1) * (55 + t * 180),
      y: 535 + t * 185, vx: 0, vy: 380, size: 4 + Math.random() * 7, life: 9, maxLife: 9 });
  }
  for (let i = 0; i < 13; i++) state.particles.push({ kind: "steam", x: W / 2 + 120 + (Math.random() * 2 - 1) * 240,
    y: 630 + Math.random() * 60, vx: 0, vy: 0, size: 20 + Math.random() * 34, life: 9, maxLife: 9 });
  say("WATER AWAY!", 99);
}
if (shot) applyShot(shot); else { state.route = buildRoute(0, seed); state.objIndex = 1; }

addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  audio.wake();
  if (key === "m") { say(audio.toggleMute() ? "SOUND OFF" : "SOUND ON", 1.2); return; }
  if (state.mode === "menu") {
    if (key >= "1" && key <= "3") { state.sector = Number(key) - 1; state.route = buildRoute(state.sector, seed); state.objIndex = 1; }
    if (key === "enter" || key === " ") startSector(state.sector);
    return;
  }
  if (key === "escape") { state.mode = "menu"; state.route = buildRoute(state.sector, seed); state.objIndex = 1; return; }
  if (key === "r") { startSector(state.sector); return; }
  if (key === "p") { state.paused = !state.paused; return; }
  if (key === " ") { dropWater(); return; }
  state.keys.add(key);
});
addEventListener("keyup", (event) => state.keys.delete(event.key.toLowerCase()));
canvas.addEventListener("pointermove", (event) => {
  const r = canvas.getBoundingClientRect();
  state.mouse = { x: (event.clientX - r.left) / r.width, y: (event.clientY - r.top) / r.height };
});
canvas.addEventListener("pointerleave", () => { state.mouse = null; });
canvas.addEventListener("pointerdown", () => {
  audio.wake();
  if (state.mode === "menu") startSector(state.sector);
  else if (state.mode === "end") startSector(state.sector);
  else dropWater();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (!shot) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.render_game_to_text = () => JSON.stringify({
  game: "TIDAL WING", mode: state.mode, sector: SECTORS[state.sector].name,
  objective: objective() ? objective().type + ":" + objective().name : null,
  firesOut: state.firesOut, tank: Math.round(state.tank), fuel: Math.round(state.fuel),
  hull: Math.round(state.hull), score: state.score, combo: state.combo,
  altFt: Math.round(120 + state.player.alt * 2400), speedKt: Math.round(state.player.speed),
  heading: Math.round(state.player.heading),
});
window.advanceTime = (ms) => { const steps = Math.max(1, Math.round(ms / 16.7)); for (let i = 0; i < steps; i++) update(1 / 60); draw(); };
