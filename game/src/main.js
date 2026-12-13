// Boot, input, HUD and overlays for Velmora Tideledger.
// The canvas paints the lake (art.js); the rules live in engine.js;
// this file wires the player's hands to both.

import { Game } from './engine.js';
import { drawScene } from './art.js';
import { SPECIES, RARITY, UPGRADES, speciesById } from './data.js';
import { sfx, setMuted, isMuted } from './sound.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = params.get('seed') || 'velmora';
const game = new Game(seed);
const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const input = { hold: false };

const SAVE_KEY = 'velmora-tideledger-v1';
function save() {
  if (shot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: game.day, coins: game.coins, upgrades: game.upgrades,
      creel: game.creel, log: game.log.slice(0, 80), dex: game.dex,
      totalEarned: game.totalEarned, spotIndex: game.spotIndex,
    }));
  } catch { /* private mode: play without saving */ }
}
function load() {
  if (shot || params.has('seed')) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    game.day = s.day || 1;
    game.coins = s.coins ?? game.coins;
    game.upgrades = { ...game.upgrades, ...s.upgrades };
    game.creel = s.creel || [];
    game.log = s.log || [];
    game.dex = s.dex || {};
    game.totalEarned = s.totalEarned || 0;
    game.spotIndex = s.spotIndex || 0;
    game.contractDone = game.contractProgress() >= game.contract.target;
    if (game.log.length) game.say(`Welcome back to Lake Velmora. Day ${game.day} — the fish remember you.`);
  } catch { /* a broken save never blocks a day of fishing */ }
}

// ---- screenshot presets: real game states, posed for the camera -------
function fakeEntry(id, kg, value, day, spot, time, extra = {}) {
  const s = speciesById(id);
  return {
    speciesId: id, name: s.name, rarity: s.rarity, kg, value,
    shiny: false, day, spot, time, perfect: false, ...extra,
  };
}
function applyShot(name) {
  game.day = 3;
  game.coins = 186;
  game.upgrades = { rod: 1, bait: 1, line: 1 };
  const todays = [
    fakeEntry('kethra', 5.24, 196, 3, 'Glassfen', '07:12'),
    fakeEntry('pelune', 2.31, 52, 3, 'Reedmere', '08:03'),
    fakeEntry('orsh', 2.74, 47, 3, 'Reedmere', '09:26'),
    fakeEntry('velplet', 1.08, 13, 3, 'Glassfen', '10:41'),
    fakeEntry('murnik', 1.52, 16, 3, 'Reedmere', '11:15'),
    fakeEntry('tivlet', 0.84, 9, 3, 'Reedmere', '12:02'),
  ];
  game.log = [
    ...todays,
    fakeEntry('ulvane', 4.42, 205, 2, 'Nacre Reach', '18:37', { perfect: true }),
    fakeEntry('dravel', 3.91, 82, 2, 'Nacre Reach', '16:20'),
    fakeEntry('sorrelk', 6.05, 238, 2, 'Nacre Reach', '19:04'),
    fakeEntry('aunth', 7.88, 588, 1, 'Glassfen', '18:52', { shiny: true }),
  ];
  game.creel = todays.slice(0, 5);
  for (const e of game.log) {
    const d = game.dex[e.speciesId] || { count: 0, bestKg: 0 };
    d.count += 1;
    d.bestKg = Math.max(d.bestKg, e.kg);
    game.dex[e.speciesId] = d;
  }
  game.totalEarned = 1240;
  game.contractDone = true;

  if (name === 'fight') {
    game.clock = 18 * 60 + 34;
    game.spotIndex = 0;
    game.state = 'fighting';
    game.bobber = { x: 930, y: 452, targetX: 930, t: 1, dur: 1, power: 0.8, landed: true };
    const species = speciesById('aunth');
    game.fight = {
      fish: {
        speciesId: 'aunth', name: 'Aunth', rarity: 'epic', kg: 8.42,
        value: 612, shiny: false, staminaMax: 96, surgePower: 1.28,
      },
      tension: 54, stamina: 41, distance: 0.46, elapsed: 7,
      surgeLeft: 0, surgeIn: 3, perfect: true, perfectTime: 2.6,
      fishX: 806, fishY: 330, leapT: 2, leaping: 0.46, angle: -0.1, surging: false,
    };
    game.say('An Aunth on the line — hold to reel, ease on the surge!');
    void species;
  } else if (name === 'cast') {
    game.clock = 8 * 60 + 24;
    game.spotIndex = 1;
    game.state = 'waiting';
    game.bobber = { x: 918, y: 452, targetX: 918, t: 1, dur: 1, power: 0.74, landed: true };
    game.biteIn = 3.2;
    game.say('Glassfen Mirror — wait for the splash and the !');
  } else if (name === 'shop') {
    game.clock = 17 * 60 + 48;
    game.spotIndex = 0;
    game.state = 'idle';
    openOverlay('shop');
    game.say('The tackle shop pays honest coin for the creel.');
  } else if (name === 'log') {
    game.clock = 19 * 60 + 6;
    game.spotIndex = 2;
    game.state = 'idle';
    openOverlay('log');
    game.say('Day 3 in the Tideledger — every fish accounted for.');
  }
}

// ---- HUD ---------------------------------------------------------------
const hudCache = {};
function setText(id, value) {
  if (hudCache[id] !== value) {
    hudCache[id] = value;
    $(id).textContent = value;
  }
}
function refreshHud() {
  setText('spotName', game.spot.name);
  setText('dayClock', `${game.day} · ${game.clockText()}`);
  setText('weather', `${game.weather.icon} ${game.weather.name}`);
  setText('coins', `${game.coins}c`);
  setText('creel', `${game.creel.length} fish · ${game.creelValue}c`);
  const c = game.contract;
  const progress = game.contractProgress();
  const shown = c.kind === 'heavy' ? progress.toFixed(1) : Math.floor(progress);
  setText('contract', game.contractDone
    ? `✓ ${c.text} (+${c.reward}c paid)`
    : `${c.text} — ${shown}/${c.target} · +${c.reward}c`);
  document.querySelector('.stat.contract').classList.toggle('done', game.contractDone);
  setText('notice', game.notice);
  document.querySelectorAll('#spots .spot').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.spot) === game.spotIndex);
  });
  const card = $('catchCard');
  if (game.state === 'caught' && game.lastCatch) {
    const f = game.lastCatch;
    const species = speciesById(f.speciesId);
    card.classList.remove('hidden');
    card.style.borderColor = RARITY[f.rarity].color;
    card.innerHTML = `
      <div class="rarity" style="color:${RARITY[f.rarity].color}">
        ${f.shiny ? '✦ SHINY · ' : ''}${RARITY[f.rarity].label.toUpperCase()}${f.perfect ? ' · PERFECT FIGHT +25%' : ''}
      </div>
      <h2>${f.name}</h2>
      <div class="rows">
        <span>Weight</span><b>${f.kg} kg</b>
        <span>Value</span><b>${f.value} coins</b>
        <span>Creel</span><b>${game.creel.length} fish · ${game.creelValue}c</b>
        <span>Today</span><b>${game.todayLog.length} fish · ${game.todayValue}c</b>
      </div>
      <p>${species.note}</p>
      <p style="margin-top:8px">Hold SPACE to cast again · <b>B</b> to sell</p>`;
  } else {
    card.classList.add('hidden');
  }
  if (game.state === 'dayend' && game.daySummary) showDayEnd();
}

// ---- overlays ----------------------------------------------------------
function openOverlay(kind) {
  game.overlay = kind;
  $('overlay').classList.remove('hidden');
  renderOverlay();
}
function closeOverlay() {
  game.overlay = null;
  $('overlay').classList.add('hidden');
  save();
}
function renderOverlay() {
  const body = $('overlayBody');
  if (game.overlay === 'shop') {
    const items = Object.entries(UPGRADES).map(([track, spec]) => {
      const level = game.upgrades[track];
      const nextCost = spec.costs[level + 1];
      const pips = '●'.repeat(level) + '○'.repeat(3 - level);
      return `<div class="shop-item">
        <div class="icon">${spec.icon}</div>
        <h3>${spec.name}</h3>
        <div class="tier">${spec.tiers[level]}</div>
        <p>${spec.blurb}</p>
        <div class="pips">${pips}</div>
        ${nextCost == null
          ? '<button type="button" disabled>Mastered ✦</button>'
          : `<button type="button" data-buy="${track}" ${game.coins < nextCost ? 'disabled' : ''}>
               ${spec.tiers[level + 1]} — ${nextCost}c</button>`}
      </div>`;
    }).join('');
    body.innerHTML = `
      <h2>The Tackle <span>Shop</span></h2>
      <p class="sub">Purse: <b style="color:#ffd166">${game.coins} coins</b> ·
        Creel: ${game.creel.length} fish worth <b style="color:#ffd166">${game.creelValue} coins</b> ·
        Today's catch so far: ${game.todayLog.length} fish, ${game.todayValue} coins of value.</p>
      <div class="shop-grid">${items}</div>
      <div class="sell-row">
        <div>
          <strong>Sell the whole creel — ${game.creelValue} coins</strong>
          <p>${game.creel.length
            ? game.creel.map((f) => `${f.name} ${f.kg}kg (${f.value}c)`).join(' · ')
            : 'The creel is empty. The lake is waiting.'}</p>
        </div>
        <button type="button" class="big-btn" id="sellBtn" ${game.creel.length ? '' : 'disabled'}>
          Sell all 🪙</button>
      </div>`;
    body.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (game.buyUpgrade(btn.dataset.buy)) { renderOverlay(); refreshHud(); save(); }
      });
    });
    const sell = $('sellBtn');
    if (sell) sell.addEventListener('click', () => {
      game.sellCreel();
      renderOverlay();
      refreshHud();
      save();
    });
  } else if (game.overlay === 'log') {
    const rows = game.log.slice(0, 9).map((f) => `<tr>
      <td><b style="color:${RARITY[f.rarity].color}">${f.shiny ? '✦ ' : ''}${f.name}</b></td>
      <td>${RARITY[f.rarity].label}</td><td>${f.kg} kg</td>
      <td>Day ${f.day} · ${f.time}</td><td>${f.spot}</td>
      <td class="val">${f.value}c</td></tr>`).join('');
    const dex = SPECIES.map((s) => {
      const d = game.dex[s.id];
      return `<div class="dex-cell ${d ? '' : 'unknown'}">
        <b><span class="dot" style="background:${s.body}"></span>${d ? s.name : '???'}</b>
        ${d ? `${RARITY[s.rarity].label} · caught ×${d.count}<br>best ${d.bestKg} kg`
            : `${RARITY[s.rarity].label} · not yet met`}
      </div>`;
    }).join('');
    const speciesFound = Object.keys(game.dex).length;
    body.innerHTML = `
      <h2>The <span>Tideledger</span></h2>
      <p class="sub">Every fish you have ever landed, written down fair.</p>
      <div class="log-summary">
        <div class="chip"><b>${game.todayLog.length} fish · ${game.todayValue}c</b>today's catch &amp; value</div>
        <div class="chip"><b>${game.creel.length} fish · ${game.creelValue}c</b>in the creel, unsold</div>
        <div class="chip"><b>${game.coins}c</b>coins in purse</div>
        <div class="chip"><b>${speciesFound} / ${SPECIES.length}</b>species discovered</div>
        <div class="chip"><b>${game.log.length}</b>fish all-time</div>
      </div>
      ${game.log.length
        ? `<table class="log-table"><thead><tr>
             <th>FISH</th><th>RARITY</th><th>WEIGHT</th><th>WHEN</th><th>WHERE</th>
             <th style="text-align:right">VALUE</th></tr></thead><tbody>${rows}</tbody></table>`
        : '<p class="sub">No fish yet. Hold SPACE, cast, and make the first entry.</p>'}
      <div class="dex-grid">${dex}</div>`;
  } else if (game.overlay === 'help') {
    body.innerHTML = `
      <h2>How to fish <span>Velmora</span></h2>
      <p class="sub">One lake, three spots, twelve invented species, and a ledger
        that must balance by dusk. A day runs 06:30–21:00.</p>
      <div class="help-cols">
        <div>
          <h3>The cast &amp; the fight</h3>
          <ul>
            <li><b>Hold SPACE or mouse</b> to charge, release to cast. Far casts reach deeper, rarer water.</li>
            <li>Wait for the splash and the red <b>!</b>, then <b>click / SPACE</b> to strike.</li>
            <li><b>Hold</b> to reel, <b>release</b> to ease. Keep tension in the green perfect band to tire the fish fast (+25% value).</li>
            <li>When it <b>surges</b>, ease off — past the SNAP mark the line breaks.</li>
          </ul>
        </div>
        <div>
          <h3>The ledger</h3>
          <ul>
            <li>Landed fish fill the <b>creel</b>; sell them in the shop (<b>B</b>) for coins.</li>
            <li>Upgrade <b>rod, bait and line</b> to reach bigger, rarer fish safely.</li>
            <li>Fill the daily <b>contract</b> for a guild bonus. Golden hours (dawn &amp; dusk), mist and the Glassfen favour rare fish.</li>
            <li><b>1–3</b> change spots · <b>L</b> log &amp; species dex · <b>M</b> mute · <b>Esc</b> close.</li>
          </ul>
        </div>
      </div>`;
  }
}

function showDayEnd() {
  const s = game.daySummary;
  const card = $('dayEnd');
  if (!card.classList.contains('hidden')) return;
  card.classList.remove('hidden');
  $('dayEndCard').innerHTML = `
    <h2>Day ${s.day} <span>settled</span></h2>
    <p class="sub">The lantern is lit, the lake goes dark, and the Tideledger closes its page.</p>
    <div class="ledger">
      <div><span>Fish landed</span><b>${s.count}</b></div>
      <div><span>Value of the day's catch</span><b>${s.value} coins</b></div>
      <div><span>Best fish</span><b>${s.best ? `${s.best.name} · ${s.best.kg} kg · ${s.best.value}c` : '—'}</b></div>
      <div><span>Contract</span><b>${s.contractDone ? `✓ +${s.contract.reward}c` : 'unfulfilled'}</b></div>
      <div><span>Creel unsold</span><b>${game.creel.length} fish · ${game.creelValue}c</b></div>
      <div><span>Purse</span><b>${game.coins} coins</b></div>
    </div>
    <button type="button" class="big-btn" id="nextDayBtn">Begin day ${s.day + 1} →</button>`;
  $('nextDayBtn').addEventListener('click', () => {
    card.classList.add('hidden');
    game.startNextDay();
    save();
  });
}

// ---- input -------------------------------------------------------------
function press() {
  input.hold = true;
  game.pressAction();
}
function release() {
  input.hold = false;
  game.releaseAction();
}
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', () => { if (input.hold) release(); });
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (key === 'b') game.overlay === 'shop' ? closeOverlay() : openOverlay('shop');
  else if (key === 'l') game.overlay === 'log' ? closeOverlay() : openOverlay('log');
  else if (key === 'h') game.overlay === 'help' ? closeOverlay() : openOverlay('help');
  else if (key === 'm') toggleSound();
  else if (key === 'escape') closeOverlay();
  else if (['1', '2', '3'].includes(key)) game.setSpot(Number(key) - 1);
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { e.preventDefault(); release(); }
});
$('btnShop').addEventListener('click', () => openOverlay('shop'));
$('btnLog').addEventListener('click', () => openOverlay('log'));
$('btnHelp').addEventListener('click', () => openOverlay('help'));
$('overlayClose').addEventListener('click', closeOverlay);
$('overlay').addEventListener('pointerdown', (e) => {
  if (e.target === $('overlay')) closeOverlay();
});
document.querySelectorAll('#spots .spot').forEach((btn) => {
  btn.addEventListener('click', () => game.setSpot(Number(btn.dataset.spot)));
});
function toggleSound() {
  setMuted(!isMuted());
  $('btnSound').textContent = isMuted() ? '🔇' : '🔊';
}
$('btnSound').addEventListener('click', toggleSound);

// ---- main loop ---------------------------------------------------------
load();
if (shot) applyShot(shot);
refreshHud();

let last = performance.now();
let saveT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot === 'fight' && game.fight) {
    // Hold the posed leap for the camera while the lake stays alive.
    game.time += dt;
    for (const s of game.shadows) {
      s.x += s.dir * s.speed * dt;
      s.phase += dt * 3;
      if (s.x < 470) s.dir = 1;
      if (s.x > 1245) s.dir = -1;
    }
    game.fight.leaping = 0.46;
    game.fight.fishY = 438 + 26 - Math.sin((1 - 0.46 / 0.85) * Math.PI) * 150;
    game.fight.angle = -0.08 + Math.sin(game.time * 2) * 0.04;
  } else if (shot) {
    game.time += dt;
    for (const s of game.shadows) {
      s.x += s.dir * s.speed * dt;
      s.phase += dt * 3;
      if (s.x < 470) s.dir = 1;
      if (s.x > 1245) s.dir = -1;
    }
    for (const r of game.ripples) { r.r += dt * 52; r.a = 0.75 * (1 - r.r / r.max); }
    game.ripples = game.ripples.filter((r) => r.r < r.max);
    if (shot === 'cast' && Math.random() < dt * 0.9 && game.bobber) {
      game.addRipple(game.bobber.x, 454);
    }
  } else {
    game.update(dt, input);
  }
  for (const event of game.events.splice(0)) {
    if (event.startsWith('caught:')) sfx.caught(event.split(':')[1]);
    else if (sfx[event]) sfx[event]();
    if (['caught', 'coin', 'buy', 'contract'].some((k) => event.startsWith(k))) save();
  }
  drawScene(ctx, game);
  refreshHud();
  saveT += dt;
  if (saveT > 5) { saveT = 0; save(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing scripts.
window.__velmora = game;
