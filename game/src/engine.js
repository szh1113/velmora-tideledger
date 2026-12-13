// The rules of Velmora Tideledger: cast, wait, hook, fight, land, sell,
// upgrade, and fill the day's contract before the light goes.
// Core fight tuning follows the design pass: hold to reel, release to ease,
// keep tension in the perfect band, and never let it reach the line limit.

import { SPOTS, SPECIES, RARITY, WEATHERS, UPGRADES, CONTRACTS } from './data.js';
import { Rng, clamp, lerp } from './rng.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const ANGLER = { x: 318, y: 452 };
export const ROD_TIP = { x: 452, y: 286 };

const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export class Game {
  constructor(seed) {
    this.rng = new Rng(seed);
    this.seed = seed;
    this.state = 'idle'; // idle|charging|flying|waiting|bite|fighting|caught|escaped|dayend
    this.overlay = null; // shop|log|help
    this.day = 1;
    this.clock = 8 * 60 + 20; // minutes after midnight
    this.weather = WEATHERS[0];
    this.spotIndex = 0;
    this.coins = 45;
    this.upgrades = { rod: 0, bait: 0, line: 0 };
    this.creel = [];      // fish caught, not yet sold
    this.log = [];        // every fish ever landed, newest first
    this.dex = {};        // species id -> {count, bestKg}
    this.contract = CONTRACTS[0];
    this.contractDone = false;
    this.totalEarned = 0;
    this.bestFish = null;
    this.charge = 0;
    this.chargeDir = 1;
    this.bobber = null;   // {x,y,vx,vy,targetX,landed}
    this.biteIn = 0;
    this.biteWindow = 0;
    this.nibbleAt = 0;
    this.fight = null;
    this.lastCatch = null;
    this.notice = 'Hold SPACE or the mouse to charge your cast.';
    this.noticeT = 0;
    this.events = [];
    this.ripples = [];
    this.particles = [];
    this.shadows = [];
    this.time = 0;
    this.reelTickT = 0;
    this.strainT = 0;
    this.daySummary = null;
    for (let i = 0; i < 7; i++) this.shadows.push(this.makeShadow(true));
  }

  get spot() { return SPOTS[this.spotIndex]; }
  get creelValue() { return this.creel.reduce((n, f) => n + f.value, 0); }
  get todayLog() { return this.log.filter((f) => f.day === this.day); }
  get todayValue() { return this.todayLog.reduce((n, f) => n + f.value, 0); }
  get lineLimit() { return 78 + this.upgrades.line * 9; }

  clockText() {
    const h = Math.floor(this.clock / 60);
    const m = Math.floor(this.clock % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  timeBand() {
    const h = this.clock / 60;
    if (h < 9.5 || h >= 18) return 'golden';
    if (h >= 12 && h < 15) return 'midday';
    return 'day';
  }

  emit(name) { this.events.push(name); }
  say(text) { this.notice = text; this.noticeT = 0; }

  makeShadow(anywhere = false) {
    const species = this.rng.pick(SPECIES.slice(0, 9));
    return {
      species,
      x: anywhere ? this.rng.range(520, 1220) : (this.rng.chance(0.5) ? 500 : 1240),
      y: this.rng.range(WATER_Y + 46, H - 56),
      dir: this.rng.chance(0.5) ? 1 : -1,
      speed: this.rng.range(14, 42),
      phase: this.rng.range(0, Math.PI * 2),
      scale: this.rng.range(0.55, 1.05) * species.len,
    };
  }

  generateFish() {
    const band = this.timeBand();
    const weatherMult = {
      clear: { common: 1, uncommon: 1, rare: 1, epic: 1, legendary: 1 },
      mist: { common: 0.9, uncommon: 1.2, rare: 1.4, epic: 1.25, legendary: 1.5 },
      rain: { common: 1.15, uncommon: 1.25, rare: 1.1, epic: 1, legendary: 0.85 },
      wind: { common: 1.1, uncommon: 0.85, rare: 0.8, epic: 0.75, legendary: 0.7 },
    }[this.weather.id];
    const rows = SPECIES.map((s) => {
      let weight = s.spots[this.spotIndex] * RARITY[s.rarity].mult * weatherMult[s.rarity];
      if (band === 'golden' && RARITY_ORDER.indexOf(s.rarity) >= 2) weight *= 1.7;
      if (band === 'midday' && s.rarity === 'common') weight *= 1.35;
      if (RARITY_ORDER.indexOf(s.rarity) >= 1) weight *= 1 + this.upgrades.bait * 0.16;
      return { value: s, weight };
    });
    const species = this.rng.weighted(rows);
    const kg = Math.max(0.2,
      species.kg * this.rng.range(0.62, 1.5) * (1 + this.upgrades.rod * 0.04));
    const shiny = this.rng.chance(0.02);
    return {
      speciesId: species.id,
      name: species.name,
      rarity: species.rarity,
      kg: Math.round(kg * 100) / 100,
      value: Math.round(species.price * kg * (shiny ? 3 : 1) * (1 + this.upgrades.rod * 0.02)),
      shiny,
      staminaMax: 34 + kg * 4.6 + RARITY_ORDER.indexOf(species.rarity) * 7,
      surgePower: 0.9 + kg * 0.045,
    };
  }

  // ---- player actions -------------------------------------------------
  pressAction() {
    if (this.overlay) return;
    if (this.state === 'idle' || this.state === 'caught' || this.state === 'escaped') {
      this.state = 'charging';
      this.charge = 0;
      this.chargeDir = 1;
      this.lastCatch = null;
    } else if (this.state === 'bite') {
      this.hookFish();
    } else if (this.state === 'waiting') {
      // A hopeful early tug: usually just scares the fish.
      this.say('Too soon — wait for the splash and the !');
      this.emit('nibble');
      this.biteIn += 1.2;
    }
  }

  releaseAction() {
    if (this.state !== 'charging') return;
    const power = clamp(this.charge, 0.08, 1);
    const reach = 520 + this.upgrades.rod * 36;
    const targetX = ROD_TIP.x + 150 + power * reach;
    this.bobber = {
      x: ROD_TIP.x, y: ROD_TIP.y,
      targetX: Math.min(targetX, 1190),
      t: 0, dur: 0.62 + power * 0.35, power, landed: false,
    };
    this.state = 'flying';
    this.emit('cast');
    this.say(power > 0.92 ? 'A mighty cast!' : power < 0.3 ? 'A gentle plip close in.' : 'Out she goes…');
  }

  hookFish() {
    const fish = this.generateFish();
    this.fight = {
      fish,
      tension: 34,
      stamina: fish.staminaMax,
      distance: 1,
      elapsed: 0,
      surgeLeft: 0,
      surgeIn: this.rng.range(2.2, 4.2),
      perfect: false,
      perfectTime: 0,
      fishX: this.bobber ? this.bobber.x : 900,
      fishY: WATER_Y + 60,
      leapT: this.rng.range(0.6, 1.6),
      leaping: 0,
      angle: 0,
    };
    this.state = 'fighting';
    this.emit('hook');
    this.emit('splash');
    this.addSplash(this.fight.fishX, WATER_Y + 6, 26);
    this.say('Hooked! Hold to reel — ease off when it surges.');
  }

  setSpot(index) {
    if (index === this.spotIndex || index < 0 || index >= SPOTS.length) return;
    if (['fighting', 'bite'].includes(this.state)) return;
    this.spotIndex = index;
    this.state = 'idle';
    this.bobber = null;
    this.say(`${this.spot.name} — ${this.spot.blurb}`);
    this.shadows = [];
    for (let i = 0; i < 7; i++) this.shadows.push(this.makeShadow(true));
  }

  sellCreel() {
    if (!this.creel.length) { this.emit('denied'); return 0; }
    const total = this.creelValue;
    this.coins += total;
    this.totalEarned += total;
    this.creel = [];
    this.emit('coin');
    this.say(`Sold the creel for ${total} coins. The ledger smiles.`);
    return total;
  }

  buyUpgrade(track) {
    const spec = UPGRADES[track];
    const level = this.upgrades[track];
    const cost = spec.costs[level + 1];
    if (cost == null) { this.emit('denied'); return false; }
    if (this.coins < cost) {
      this.emit('denied');
      this.say(`Not enough coins — ${spec.tiers[level + 1]} costs ${cost}.`);
      return false;
    }
    this.coins -= cost;
    this.upgrades[track] += 1;
    this.emit('buy');
    this.say(`${spec.name} upgraded: ${spec.tiers[level + 1]}.`);
    return true;
  }

  // ---- simulation -----------------------------------------------------
  addRipple(x, y, big = false) {
    this.ripples.push({ x, y, r: big ? 10 : 5, max: big ? 92 : 46, a: 0.75 });
    if (this.ripples.length > 40) this.ripples.shift();
  }

  addSplash(x, y, count = 16) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: this.rng.range(-95, 95),
        vy: this.rng.range(-230, -60),
        life: this.rng.range(0.35, 0.8),
        t: 0, size: this.rng.range(1.6, 4.2),
      });
    }
    this.addRipple(x, y + 4, count > 20);
  }

  contractProgress() {
    const c = this.contract;
    const today = this.todayLog;
    if (c.kind === 'value') return this.todayValue;
    if (c.kind === 'count') return today.length;
    if (c.kind === 'heavy') return today.reduce((m, f) => Math.max(m, f.kg), 0);
    if (c.kind === 'rare') {
      return today.some((f) => RARITY_ORDER.indexOf(f.rarity) >= 2) ? 1 : 0;
    }
    return 0;
  }

  checkContract() {
    if (this.contractDone) return;
    if (this.contractProgress() >= this.contract.target) {
      this.contractDone = true;
      this.coins += this.contract.reward;
      this.emit('contract');
      this.say(`Contract fulfilled! +${this.contract.reward} coins from the Tideledger guild.`);
    }
  }

  landFish() {
    const fish = this.fight.fish;
    const entry = {
      ...fish, day: this.day, spot: this.spot.short, time: this.clockText(),
      perfect: this.fight.perfectTime > 2.2,
    };
    if (entry.perfect) entry.value = Math.round(entry.value * 1.25);
    this.creel.push(entry);
    this.log.unshift(entry);
    const dex = this.dex[fish.speciesId] || { count: 0, bestKg: 0 };
    dex.count += 1;
    dex.bestKg = Math.max(dex.bestKg, fish.kg);
    this.dex[fish.speciesId] = dex;
    if (!this.bestFish || fish.value > this.bestFish.value) this.bestFish = entry;
    this.lastCatch = entry;
    this.state = 'caught';
    this.fight = null;
    this.bobber = null;
    this.emit('caught:' + fish.rarity);
    this.addSplash(ANGLER.x + 96, WATER_Y + 8, 30);
    this.say(`${fish.shiny ? '✦ Shiny ' : ''}${fish.name} landed — ${fish.kg} kg, worth ${entry.value} coins.`);
    this.checkContract();
  }

  loseFish(reason) {
    this.state = 'escaped';
    this.fight = null;
    this.bobber = null;
    this.say(reason);
  }

  endDay() {
    const today = this.todayLog;
    this.daySummary = {
      day: this.day,
      count: today.length,
      value: this.todayValue,
      best: today.reduce((b, f) => (!b || f.value > b.value ? f : b), null),
      contract: this.contract,
      contractDone: this.contractDone,
    };
    this.state = 'dayend';
    this.emit('dayEnd');
  }

  startNextDay() {
    this.day += 1;
    this.clock = 6 * 60 + 30;
    this.weather = this.rng.pick(WEATHERS);
    this.contract = CONTRACTS[(this.day - 1) % CONTRACTS.length];
    this.contractDone = false;
    this.state = 'idle';
    this.bobber = null;
    this.fight = null;
    this.daySummary = null;
    this.say(`Day ${this.day} on Lake Velmora. ${this.weather.name}. Contract: ${this.contract.text}.`);
  }

  update(dt, input) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.noticeT += dt;

    // Ambient life always swims.
    for (const s of this.shadows) {
      s.x += s.dir * s.speed * dt;
      s.phase += dt * 3;
      if (s.x < 470) { s.x = 470; s.dir = 1; }
      if (s.x > 1245) { s.x = 1245; s.dir = -1; }
    }
    for (const r of this.ripples) { r.r += dt * 52; r.a = 0.75 * (1 - r.r / r.max); }
    this.ripples = this.ripples.filter((r) => r.r < r.max);
    for (const p of this.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 620 * dt;
    }
    this.particles = this.particles.filter((p) => p.t < p.life);

    if (this.overlay || this.state === 'dayend') return;

    // The day passes: one game minute every 0.55 real seconds.
    this.clock += dt / 0.55;
    if (this.clock >= 21 * 60) { this.endDay(); return; }

    if (this.state === 'charging') {
      this.charge += this.chargeDir * dt * 0.85;
      if (this.charge >= 1) { this.charge = 1; this.chargeDir = -1; }
      if (this.charge <= 0) { this.charge = 0; this.chargeDir = 1; }
    } else if (this.state === 'flying' && this.bobber) {
      const b = this.bobber;
      b.t += dt / b.dur;
      if (b.t >= 1) {
        b.x = b.targetX;
        b.y = WATER_Y + 14;
        b.landed = true;
        this.state = 'waiting';
        const baitSpeed = 1 - this.upgrades.bait * 0.13;
        this.biteIn = this.rng.range(2.4, 6.4) * baitSpeed * this.weather.bite;
        this.nibbleAt = this.biteIn * this.rng.range(0.35, 0.7);
        this.emit('plip');
        this.addSplash(b.x, WATER_Y + 12, 12);
        this.say('Wait for it… strike on the !');
      } else {
        b.x = lerp(ROD_TIP.x, b.targetX, b.t);
        const arc = Math.sin(b.t * Math.PI) * (120 + b.power * 130);
        b.y = lerp(ROD_TIP.y, WATER_Y + 14, b.t) - arc;
      }
    } else if (this.state === 'waiting') {
      this.biteIn -= dt;
      if (this.nibbleAt > 0 && this.biteIn <= this.nibbleAt) {
        this.nibbleAt = 0;
        this.emit('nibble');
        if (this.bobber) this.addRipple(this.bobber.x, WATER_Y + 16);
        this.say('A nibble… not yet.');
      }
      if (this.biteIn <= 0) {
        this.state = 'bite';
        this.biteWindow = 0.95 + this.upgrades.bait * 0.08;
        this.emit('bite');
        this.emit('splash');
        if (this.bobber) this.addSplash(this.bobber.x, WATER_Y + 12, 22);
        this.say('STRIKE! Click or press SPACE!');
      }
    } else if (this.state === 'bite') {
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) {
        this.state = 'idle';
        this.bobber = null;
        this.emit('escape');
        this.say('It spat the hook. Cast again.');
      }
    } else if (this.state === 'fighting' && this.fight) {
      this.updateFight(dt, input.hold);
    }
  }

  updateFight(dt, holding) {
    const f = this.fight;
    f.elapsed += dt;

    if (f.surgeLeft <= 0) {
      f.surgeIn -= dt;
      if (f.surgeIn <= 0) {
        f.surgeLeft = this.rng.range(0.9, 1.6);
        f.surgeIn = this.rng.range(2.8, 5.2);
        this.emit('splash');
        this.addSplash(f.fishX, WATER_Y + 8, 18);
      }
    }
    const surging = f.surgeLeft > 0;
    if (surging) f.surgeLeft -= dt;
    f.surging = surging;

    const reelPower = 1 + this.upgrades.rod * 0.14;
    if (holding) {
      f.tension += (surging ? 25 : 15) * f.fish.surgePower * dt;
      f.perfect = f.tension >= 42 && f.tension <= 62;
      if (f.perfect) f.perfectTime += dt;
      f.stamina -= (f.perfect ? 13 : 7.5) * reelPower * dt;
      f.distance -= (f.perfect ? 0.185 : 0.105) * reelPower * dt;
      this.reelTickT -= dt;
      if (this.reelTickT <= 0) { this.reelTickT = 0.09; this.emit('reelTick'); }
    } else {
      f.tension -= (surging ? 9 : 18) * dt;
      f.stamina += surging ? -1.2 * dt : 4.5 * dt;
      if (surging) f.distance += 0.02 * f.fish.surgePower * dt;
      f.perfect = false;
    }

    f.tension = clamp(f.tension, 0, 115);
    f.stamina = clamp(f.stamina, 0, f.fish.staminaMax);
    f.distance = clamp(f.distance, -0.05, 1.05);

    // The fish runs between the bobber point and the dock, and leaps.
    const homeX = ANGLER.x + 120;
    const farX = this.bobber ? this.bobber.x : 920;
    f.fishX = lerp(homeX, farX, clamp(f.distance, 0, 1));
    f.leapT -= dt;
    if (f.leapT <= 0 && f.leaping <= 0) {
      f.leaping = 0.85;
      f.leapT = this.rng.range(1.6, 3.4);
      this.emit('splash');
      this.addSplash(f.fishX, WATER_Y + 8, 20);
    }
    if (f.leaping > 0) {
      f.leaping -= dt;
      const t = 1 - Math.max(0, f.leaping) / 0.85;
      f.fishY = WATER_Y + 26 - Math.sin(t * Math.PI) * 150;
      f.angle = lerp(-0.75, 0.8, t);
      if (f.leaping <= 0) this.addSplash(f.fishX, WATER_Y + 8, 22);
    } else {
      f.fishY = WATER_Y + 58 + Math.sin(this.time * 5 + f.elapsed) * 12;
      f.angle = Math.sin(this.time * 6) * 0.16;
      if (this.rng.chance(dt * 2.2)) this.addRipple(f.fishX, WATER_Y + 14);
    }

    if (f.tension > this.lineLimit - 14) {
      this.strainT -= dt;
      if (this.strainT <= 0) { this.strainT = 0.34; this.emit('strain'); }
    }

    if (f.tension >= this.lineLimit) {
      this.emit('snap');
      this.loseFish('SNAP! The line gave way. Ease off during surges — or buy a stronger line.');
    } else if (f.distance <= 0 || f.stamina <= 0) {
      this.landFish();
    } else if (f.distance >= 1 && f.elapsed > 6) {
      this.emit('escape');
      this.loseFish('It ran to the deep and shook free.');
    }
  }
}
