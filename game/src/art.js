// All of Lake Velmora is drawn in code on one canvas: sky, hills, pines,
// water, the dock, the angler, and twelve invented fish. No image files.

import { W, H, WATER_Y, ANGLER, ROD_TIP } from './engine.js';
import { speciesById } from './data.js';
import { clamp, lerp } from './rng.js';

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

// How deep into dusk we are: 0 at midday, 1 at 21:00.
function duskAmount(clock) {
  const h = clock / 60;
  if (h < 16.5) return clamp((9.5 - h) / 3.5, 0, 0.55);
  return clamp((h - 16.5) / 4.5, 0, 1);
}

export function drawFish(ctx, species, x, y, scale, angle = 0, flip = 1, alpha = 1, shiny = false) {
  const L = 106 * scale;
  const Hh = 28 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;

  // Tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -Hh * 0.95, -L * 0.66, -Hh * 0.1);
  ctx.quadraticCurveTo(-L * 0.6, 0, -L * 0.66, Hh * 0.1);
  ctx.quadraticCurveTo(-L * 0.72, Hh * 0.95, -L * 0.42, 0);
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(0, -Hh, 0, Hh);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.18, -Hh * 1.05, L * 0.22, -Hh * 0.72);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.28, L * 0.55, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.3, L * 0.2, Hh * 0.78);
  ctx.quadraticCurveTo(-L * 0.18, Hh * 1.02, -L * 0.48, 0);
  ctx.fill();

  // Patterns, clipped to the body
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = alpha * 0.5;
  if (species.pattern === 'stripes') {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 4; i++) {
      const sx = -L * 0.3 + i * L * 0.19;
      ctx.beginPath();
      ctx.ellipse(sx, 0, L * 0.045, Hh * 1.05, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = species.fin;
    const spots = [[-0.3, -0.3], [-0.12, 0.25], [0.05, -0.42], [0.18, 0.3], [-0.2, 0.45], [0.3, -0.1]];
    for (const [px, py] of spots) {
      ctx.beginPath();
      ctx.arc(px * L, py * Hh, 5.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'band') {
    ctx.fillStyle = species.fin;
    ctx.fillRect(L * 0.02, -Hh * 1.1, L * 0.13, Hh * 2.2);
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillRect(-L * 0.28, -Hh * 1.1, L * 0.08, Hh * 2.2);
  } else if (species.pattern === 'moon') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(L * 0.05, -Hh * 0.1, Hh * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(L * 0.13, -Hh * 0.22, Hh * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  } else if (species.pattern === 'stars') {
    ctx.fillStyle = '#ffe9a3';
    const stars = [[-0.32, -0.2], [-0.1, 0.35], [0.08, -0.45], [0.24, 0.15], [-0.18, -0.55]];
    for (const [px, py] of stars) drawStar(ctx, px * L, py * Hh, 6 * scale);
  } else if (species.pattern === 'crown') {
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(L * 0.08, -Hh * 0.78);
    ctx.lineTo(L * 0.16, -Hh * 1.35);
    ctx.lineTo(L * 0.24, -Hh * 0.85);
    ctx.lineTo(L * 0.33, -Hh * 1.3);
    ctx.lineTo(L * 0.4, -Hh * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Dorsal and pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -Hh * 0.82);
  ctx.quadraticCurveTo(L * 0.05, -Hh * 1.45, L * 0.24, -Hh * 0.68);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.6, -L * 0.12, -Hh * 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.16, Hh * 0.42, L * 0.13, Hh * 0.3, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.4, 2.4 * scale);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.62, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.4, -Hh * 0.22, 6.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath();
  ctx.arc(L * 0.42, -Hh * 0.22, 3.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.44, -Hh * 0.3, 1.3 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.lineWidth = Math.max(1.2, 2 * scale);
  ctx.beginPath();
  ctx.arc(L * 0.5, Hh * 0.12, 5 * scale, 0.4, 2.4);
  ctx.stroke();

  if (shiny) {
    ctx.fillStyle = '#fff7ae';
    drawStar(ctx, -L * 0.1, -Hh * 0.9, 9 * scale);
    drawStar(ctx, L * 0.34, Hh * 0.75, 7 * scale);
    drawStar(ctx, -L * 0.44, Hh * 0.4, 6 * scale);
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - h * 0.03, y - h * 0.16, h * 0.06, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const wdt = h * (0.42 - i * 0.1);
    const ty = y - h * (0.12 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + wdt / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScene(ctx, game) {
  const t = game.time;
  const spot = game.spot;
  const dusk = duskAmount(game.clock);
  const dayT = clamp((game.clock / 60 - 6) / 15, 0, 1);
  const sunX = lerp(180, 1100, dayT);
  const sunY = 330 - Math.sin(dayT * Math.PI) * 235;

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, mix(spot.sky[2], '#1c2a52', dusk * 0.75));
  sky.addColorStop(0.55, mix(spot.sky[1], '#7a4a72', dusk * 0.7));
  sky.addColorStop(1, mix(spot.sky[0], '#ff9e64', dusk * 0.55));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars at dusk
  if (dusk > 0.35) {
    ctx.fillStyle = `rgba(255,255,255,${(dusk - 0.35) * 1.1})`;
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 260;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Sun with halo
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.25, 'rgba(255,205,110,0.45)');
  halo.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Clouds and birds
  const cloudColor = `rgba(255,${Math.round(lerp(252, 190, dusk))},${Math.round(lerp(245, 170, dusk))},0.82)`;
  cloud(ctx, ((t * 9) % 1500) - 120, 84, 1.15, cloudColor);
  cloud(ctx, ((t * 6 + 620) % 1500) - 120, 138, 0.85, cloudColor);
  cloud(ctx, ((t * 12 + 1020) % 1500) - 120, 58, 0.7, cloudColor);
  ctx.strokeStyle = 'rgba(40,50,70,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 26 + i * 190) % 1450) - 80;
    const by = 96 + (i % 3) * 34 + Math.sin(t * 2 + i) * 6;
    const flap = Math.sin(t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }

  // Far hills and pine shore
  ctx.fillStyle = mix(spot.far, '#2c3a5e', dusk * 0.65);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(220, 268, 470, 352);
  ctx.quadraticCurveTo(700, 272, 940, 348);
  ctx.quadraticCurveTo(1130, 292, W, 356);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(spot.hill, '#1d2c46', dusk * 0.7);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(300, 330, 620, 392);
  ctx.quadraticCurveTo(950, 336, W, 398);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const px = 18 + i * 50 + ((i * 37) % 23);
    const ph = 54 + ((i * 53) % 46);
    const baseY = WATER_Y - 6 - Math.abs(Math.sin(i * 1.3)) * 26;
    if (px > 210 && px < 470) continue; // keep the dock clearing open
    pine(ctx, px, baseY, ph, mix(spot.hill, '#16233a', 0.35 + dusk * 0.5));
  }

  // Water
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, mix(spot.water[0], '#3a4a7d', dusk * 0.55));
  water.addColorStop(0.45, mix(spot.water[1], '#22335c', dusk * 0.6));
  water.addColorStop(1, mix(spot.water[2], '#101c38', dusk * 0.6));
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 12 + i * 5.6;
    const spread = 26 + i * 3.4;
    const gx = sunX + Math.sin(i * 12.9898 + Math.floor(t * 2.2) * 0.7) * spread;
    const len = 14 + ((i * 29) % 30);
    ctx.fillStyle = `rgba(255,224,150,${0.34 - i * 0.005})`;
    ctx.fillRect(gx - len / 2, gy, len, 2.6);
  }
  // Gentle wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const wy = WATER_Y + 22 + i * 11.5;
    const wx = ((i * 211 + t * (14 + (i % 5) * 5)) % 1400) - 60;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 26, wy - 3.5, wx + 54, wy);
    ctx.stroke();
  }

  // Underwater fish shadows (coloured, readable, alive)
  for (const s of game.shadows) {
    const bobY = s.y + Math.sin(s.phase) * 5;
    drawFish(ctx, s.species, s.x, bobY, s.scale * 0.66,
      Math.sin(s.phase) * 0.07, s.dir, 0.46);
  }

  // Ripples and splash particles
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawDockAndAngler(ctx, game, dusk);
  drawLineAndBobber(ctx, game);

  // Hooked fish
  if (game.state === 'fighting' && game.fight) {
    const f = game.fight;
    const species = speciesById(f.fish.speciesId);
    const scale = 0.85 * species.len * clamp(f.fish.kg / species.kg, 0.75, 1.35);
    if (f.leaping > 0) {
      drawFish(ctx, species, f.fishX, f.fishY, scale, f.angle, -1, 1, f.fish.shiny);
    } else {
      drawFish(ctx, species, f.fishX, f.fishY, scale, f.angle, -1, 0.92, f.fish.shiny);
    }
  }
  // Just-landed fish, held up by the dock
  if (game.state === 'caught' && game.lastCatch) {
    const species = speciesById(game.lastCatch.speciesId);
    const lift = Math.sin(clamp(game.noticeT * 2.2, 0, 1) * Math.PI * 0.5);
    drawFish(ctx, species, ANGLER.x + 128, WATER_Y - 52 - lift * 58,
      0.95 * species.len, -0.35 + Math.sin(t * 9) * 0.09, 1, 1, game.lastCatch.shiny);
  }

  for (const p of game.particles) {
    ctx.fillStyle = `rgba(235,250,255,${0.9 * (1 - p.t / p.life)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Reeds in the near corners
  drawReeds(ctx, 26, t, dusk);
  drawReeds(ctx, W - 120, t + 2, dusk);

  drawWeather(ctx, game);
  drawFightMeters(ctx, game);
  drawCharge(ctx, game);

  if (game.state === 'bite') {
    const pulse = 1 + Math.sin(t * 18) * 0.14;
    ctx.save();
    ctx.translate(game.bobber ? game.bobber.x : 900, WATER_Y - 86);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }
}

function drawReeds(ctx, baseX, t, dusk) {
  for (let i = 0; i < 9; i++) {
    const x = baseX + i * 13;
    const hgt = 96 + ((i * 41) % 70);
    const sway = Math.sin(t * 1.4 + i * 0.9) * 7;
    ctx.strokeStyle = mix('#2f7a52', '#1c2c40', dusk * 0.6);
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = mix('#8a5a34', '#3a2c22', dusk * 0.5);
      ctx.beginPath();
      ctx.ellipse(x + sway, H - hgt - 12, 5, 17, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDockAndAngler(ctx, game, dusk) {
  const t = game.time;
  // Dock posts and planks
  ctx.fillStyle = mix('#6e4a2f', '#2c2434', dusk * 0.55);
  for (const px of [120, 250, 380]) ctx.fillRect(px, WATER_Y + 16, 17, 150);
  const plank = ctx.createLinearGradient(0, WATER_Y - 8, 0, WATER_Y + 34);
  plank.addColorStop(0, mix('#a9743f', '#4a3a44', dusk * 0.55));
  plank.addColorStop(1, mix('#7d5228', '#332a38', dusk * 0.55));
  ctx.fillStyle = plank;
  ctx.fillRect(58, WATER_Y - 6, 402, 30);
  ctx.strokeStyle = 'rgba(40,24,12,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(104 + i * 45, WATER_Y - 6);
    ctx.lineTo(104 + i * 45, WATER_Y + 24);
    ctx.stroke();
  }
  // Bucket and lantern on the dock
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(150, WATER_Y - 38);
  ctx.lineTo(188, WATER_Y - 38);
  ctx.lineTo(182, WATER_Y - 6);
  ctx.lineTo(156, WATER_Y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a3434';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(169, WATER_Y - 38, 19, Math.PI, 0);
  ctx.stroke();
  const lampGlow = 0.35 + dusk * 0.65;
  const glow = ctx.createRadialGradient(96, WATER_Y - 58, 4, 96, WATER_Y - 58, 74);
  glow.addColorStop(0, `rgba(255,214,120,${0.75 * lampGlow})`);
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(14, WATER_Y - 140, 164, 164);
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(92, WATER_Y - 44, 8, 38);
  ctx.fillStyle = '#ffd678';
  ctx.fillRect(84, WATER_Y - 72, 24, 30);
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 3;
  ctx.strokeRect(84, WATER_Y - 72, 24, 30);

  // The angler
  const ax = ANGLER.x;
  const ay = WATER_Y - 6;
  const lean = game.state === 'fighting' ? -7 : game.state === 'charging' ? -game.charge * 9 : 0;
  const breathe = Math.sin(t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(ax, ay);
  // Legs and boots
  ctx.fillStyle = '#33415c';
  ctx.fillRect(-17, -58, 14, 54);
  ctx.fillRect(4, -58, 14, 54);
  ctx.fillStyle = '#22252e';
  ctx.fillRect(-20, -8, 20, 9);
  ctx.fillRect(2, -8, 21, 9);
  // Coat
  const coat = ctx.createLinearGradient(0, -140, 0, -50);
  coat.addColorStop(0, '#e8a13c');
  coat.addColorStop(1, '#c9742c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-24 + lean, -52);
  ctx.quadraticCurveTo(-27 + lean, -112 + breathe, -12 + lean, -132 + breathe);
  ctx.lineTo(18 + lean, -132 + breathe);
  ctx.quadraticCurveTo(28 + lean, -104 + breathe, 24 + lean, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a85a24';
  ctx.fillRect(-24 + lean, -66, 48, 7);
  // Head and hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(4 + lean, -148 + breathe, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a3a';
  ctx.beginPath();
  ctx.ellipse(10 + lean, -136 + breathe, 11, 9, 0.2, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath();
  ctx.arc(12 + lean, -150 + breathe, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3d24';
  ctx.beginPath();
  ctx.ellipse(4 + lean, -160 + breathe, 31, 8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.ellipse(2 + lean, -166 + breathe, 18, 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(-15 + lean, -164 + breathe, 36, 5);
  // Arms to the rod grip
  const gripX = 58 + lean;
  const gripY = -104 + breathe;
  ctx.strokeStyle = '#d98a34';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10 + lean, -122 + breathe);
  ctx.quadraticCurveTo(38 + lean, -108 + breathe, gripX, gripY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2 + lean, -116 + breathe);
  ctx.quadraticCurveTo(30 + lean, -92 + breathe, gripX - 12, gripY + 9);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rod, bending with charge and tension
  const grip = { x: ax + 58 + lean, y: ay - 104 + breathe };
  let bend = 0;
  if (game.state === 'charging') bend = -game.charge * 46;
  if (game.state === 'fighting' && game.fight) bend = game.fight.tension * 0.55;
  if (game.state === 'bite') bend = 26;
  const tip = { x: ROD_TIP.x, y: ROD_TIP.y + bend * 0.35 };
  game._rodTip = tip;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(
    lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) + bend,
    tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (const f of [0.45, 0.68, 0.86]) {
    const px = lerp(grip.x, tip.x, f);
    const py = lerp(grip.y, tip.y, f) + bend * Math.sin(f * Math.PI) * 0.8;
    ctx.beginPath();
    ctx.arc(px, py + 5, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reel
  ctx.fillStyle = '#8a94a6';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a5468';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLineAndBobber(ctx, game) {
  const tip = game._rodTip || ROD_TIP;
  let end = null;
  if (game.state === 'fighting' && game.fight) {
    const f = game.fight;
    const species = speciesById(f.fish.speciesId);
    end = { x: f.fishX + species.len * 34, y: f.fishY - 4 };
  } else if (game.bobber) {
    end = { x: game.bobber.x, y: game.bobber.y };
  }
  if (!end) {
    // Idle line hangs from the tip with a lure
    const sway = Math.sin(game.time * 1.6) * 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16 + sway, tip.y + 66, tip.x + 6 + sway, tip.y + 118);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(tip.x + 6 + sway, tip.y + 126, 5, 10, 0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const sag = game.state === 'fighting' ? 6 : 42;
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = game.state === 'fighting' ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();

  if (game.bobber && game.state !== 'fighting') {
    const b = game.bobber;
    const bobY = b.landed
      ? b.y + Math.sin(game.time * (game.state === 'bite' ? 16 : 2.6)) * (game.state === 'bite' ? 5 : 2.4)
      : b.y;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(b.x - 1.6, bobY - 19, 3.2, 11);
    if (b.landed) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(b.x, WATER_Y + 16, 26 + Math.sin(game.time * 2.6) * 5, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawWeather(ctx, game) {
  const t = game.time;
  if (game.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(210,230,255,0.5)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 90; i++) {
      const rx = ((i * 137 + t * 260) % 1400) - 60;
      const ry = ((i * 211 + t * 640) % 760) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 24);
      ctx.stroke();
    }
  } else if (game.weather.id === 'mist') {
    for (let i = 0; i < 5; i++) {
      const my = WATER_Y - 30 + i * 26;
      const mx = ((t * (10 + i * 4) + i * 330) % 1600) - 200;
      const grad = ctx.createRadialGradient(mx, my, 10, mx, my, 330);
      grad.addColorStop(0, 'rgba(240,246,255,0.30)');
      grad.addColorStop(1, 'rgba(240,246,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(mx - 340, my - 60, 680, 120);
    }
  } else if (game.weather.id === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 7; i++) {
      const wy = 120 + i * 52;
      const wx = ((t * 330 + i * 260) % 1550) - 180;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 70, wy - 12, wx + 140, wy);
      ctx.stroke();
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFightMeters(ctx, game) {
  if (game.state !== 'fighting' || !game.fight) return;
  const f = game.fight;
  const x = 390;
  const y = H - 118;
  const w = 560;
  ctx.fillStyle = 'rgba(10,22,38,0.78)';
  roundRect(ctx, x - 18, y - 40, w + 36, 118, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 18, y - 40, w + 36, 118, 16);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(f.surging ? '⚠ IT SURGES — EASE OFF!' : 'LINE TENSION', x, y - 14);
  ctx.textAlign = 'right';
  ctx.fillStyle = f.perfect ? '#7dff9a' : '#ffd9a0';
  ctx.fillText(f.perfect ? 'PERFECT ZONE ✦' : `${Math.round(f.tension)} / ${game.lineLimit}`, x + w, y - 14);

  // Tension track with perfect band and snap limit
  const limit = game.lineLimit;
  const scaleX = (v) => x + (clamp(v, 0, 110) / 110) * w;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,220,130,0.55)';
  ctx.fillRect(scaleX(42), y, scaleX(62) - scaleX(42), 22);
  ctx.fillStyle = 'rgba(255,70,70,0.55)';
  ctx.fillRect(scaleX(limit), y, scaleX(110) - scaleX(limit), 22);
  const tensionColor = f.tension > limit - 14 ? '#ff4757' : f.perfect ? '#2ee66b' : '#ffb340';
  ctx.fillStyle = tensionColor;
  roundRect(ctx, x, y, Math.max(22, scaleX(f.tension) - x), 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(scaleX(limit) - 1.5, y - 5, 3, 32);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SNAP', scaleX(limit), y + 40);

  // Stamina and distance
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe6ff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('Fish stamina', x, y + 58);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 112, y + 46, 190, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#6bb8ff';
  roundRect(ctx, x + 112, y + 46, Math.max(12, 190 * (f.stamina / f.fish.staminaMax)), 13, 6);
  ctx.fill();
  ctx.fillStyle = '#cfe6ff';
  ctx.fillText('Distance', x + 330, y + 58);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 408, y + 46, 152, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x + 408, y + 46, Math.max(12, 152 * (1 - clamp(f.distance, 0, 1))), 13, 6);
  ctx.fill();
}

function drawCharge(ctx, game) {
  if (game.state !== 'charging') return;
  const x = 250;
  const y = 196;
  const w = 300;
  ctx.fillStyle = 'rgba(10,22,38,0.75)';
  roundRect(ctx, x - 16, y - 38, w + 32, 86, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER — release to throw', x, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, 20, 10);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#2ee66b');
  grad.addColorStop(0.7, '#ffd166');
  grad.addColorStop(1, '#ff6b35');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, Math.max(20, w * game.charge), 20, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('near · gentle fish', x, y + 38);
  ctx.textAlign = 'right';
  ctx.fillText('far · deep water', x + w, y + 38);
}
