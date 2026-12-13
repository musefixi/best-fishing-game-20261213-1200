// Senja di Dermaga Bintang — titik masuk permainan.
// State machine: aim -> charging -> flying -> waiting -> bite ->
// fight -> caught -> aim lagi, sampai hari berakhir (summary).

import { RARITY_ORDER, VIEW } from './config.js';
import { ensureAudio, isMuted, setMuted, sfx } from './audio.js';
import {
  chooseBitingSpecies, rollWeight, spawnAmbientFish, spawnSplash,
  spawnSparkles, startFight, updateAmbientFish, updateEffects, updateFight,
} from './fish.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { applyShotScene } from './shots.js';
import { clamp } from './random.js';
import {
  DAY_SECONDS, baitDef, buyUpgrade, createWorld, finishDay,
  maxCastX, recordCatch, say, sellBasket,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const baseSeed = seedParam !== null ? Number(seedParam) || seedParam : 20261213;

let dayNumber = 1;
let world = buildWorld(baseSeed);
const input = createInput(canvas, VIEW);

function buildWorld(seed) {
  const w = createWorld(seed);
  spawnAmbientFish(w);
  // Dekorasi langit dibuat sekali dengan RNG ber-seed.
  for (let i = 0; i < 7; i++) {
    const puffs = [];
    const n = w.rng.int(3, 5);
    for (let p = 0; p < n; p++) {
      puffs.push({ dx: p * 44 - n * 20, dy: w.rng.range(-8, 8), r: w.rng.range(20, 38) });
    }
    w.clouds.push({ x: w.rng.range(0, VIEW.width), y: w.rng.range(96, 220), speed: w.rng.range(4, 11), puffs });
  }
  for (let i = 0; i < 6; i++) {
    w.birds.push({
      x: w.rng.range(0, VIEW.width), y: w.rng.range(110, 240),
      speed: w.rng.range(16, 30), phase: w.rng.range(0, Math.PI * 2),
    });
  }
  for (let i = 0; i < 110; i++) {
    w.stars.push({
      x: w.rng.range(0, VIEW.width), y: w.rng.range(70, 360),
      r: w.rng.range(0.8, 2.2), phase: w.rng.range(0, Math.PI * 2),
    });
  }
  return w;
}

function restartDay() {
  const coins = world.coins;
  const upgrades = { ...world.upgrades };
  dayNumber += 1;
  world = buildWorld(`${baseSeed}-hari-${dayNumber}`);
  world.coins = coins;
  world.upgrades = upgrades;
  say(world, `Hari ke-${dayNumber} di Dermaga Bintang. Selamat memancing!`, 3.2);
}

function beginCharge() {
  world.mode = 'charging';
  world.power = 0;
  world.powerDir = 1;
}

function releaseCast() {
  const reach = 0.35 + (world.power / 100) * 0.75;
  const landX = clamp(430 + (world.aimX - 430) * reach, 452, maxCastX(world) + 30);
  const flightTime = 0.85 + world.power / 220;
  world.lure.x = world.castFrom.x;
  world.lure.y = world.castFrom.y;
  world.lure.vx = (landX - world.lure.x) / flightTime;
  world.lure.vy = (VIEW.waterY + 4 - world.lure.y - 0.5 * 920 * flightTime * flightTime) / flightTime;
  world.mode = 'flying';
  sfx.castWhoosh();
}

function landLure() {
  world.lure.y = VIEW.waterY + 6;
  world.mode = 'waiting';
  world.waitingFor = world.rng.range(2.4, 5.6) / baitDef(world).biteSpeed;
  world.nibbles = 0;
  world.nibbleT = world.rng.range(0.9, 1.8);
  spawnSplash(world, world.lure.x, VIEW.waterY, 16, 0.7);
  sfx.splash(false);
  // Beberapa ikan ambient penasaran mendekati umpan.
  for (const fish of world.ambientFish) {
    if (Math.abs(fish.x - world.lure.x) < 330 && world.rng.chance(0.6)) {
      fish.curious = world.rng.range(2, 5);
    }
  }
}

function startBite() {
  world.pendingSpecies = chooseBitingSpecies(world);
  world.mode = 'bite';
  // Ikan langka memberi jendela sentak yang lebih sempit.
  const rarityIndex = RARITY_ORDER.indexOf(world.pendingSpecies.rarity);
  world.biteWindow = Math.max(0.62, 0.98 - rarityIndex * 0.09);
  spawnSplash(world, world.lure.x, VIEW.waterY, 20, 0.9);
  sfx.biteAlert();
}

function hookFish() {
  startFight(world, world.pendingSpecies);
  spawnSplash(world, world.lure.x, VIEW.waterY, 30, 1.15);
  sfx.hookSet();
  sfx.splash(true);
}

function endFightToAim(message) {
  world.hooked = null;
  world.fight = null;
  world.mode = 'aim';
  if (message) say(world, message, 3);
}

function landCatch() {
  const species = world.hooked;
  const kg = rollWeight(world, species);
  const entry = recordCatch(world, species, kg);
  world.mode = 'caught';
  world.caughtT = 4.5;
  spawnSparkles(world, 470, VIEW.waterY - 130, 30);
  spawnSplash(world, 420, VIEW.waterY, 24, 1);
  sfx.catchJingle(RARITY_ORDER.indexOf(entry.rarity));
}

function handleFightEvent(event) {
  if (event === 'jump') {
    spawnSplash(world, world.fight.fishX, VIEW.waterY, 24, 1.1);
    sfx.splash(true);
  } else if (event === 'caught') {
    landCatch();
  } else if (event === 'snapped') {
    world.snapped += 1;
    sfx.lineSnap();
    endFightToAim('Senar putus! Lepaskan gulungan saat tension merah.');
  } else if (event === 'escaped') {
    world.escaped += 1;
    sfx.escape();
    endFightToAim('Ikan lepas dan berenang menjauh…');
  }
}

function handleShopKey(key) {
  if (key === 's') {
    const gained = sellBasket(world);
    if (gained > 0) {
      sfx.coin();
      say(world, `Terjual! +${gained} koin masuk kantong.`, 2.6);
    } else {
      sfx.denied();
      say(world, 'Keranjang masih kosong.', 1.8);
    }
    return;
  }
  const byKey = { 1: 'rod', 2: 'reel', 3: 'bait' };
  const upgradeId = byKey[key];
  if (!upgradeId) return;
  const result = buyUpgrade(world, upgradeId);
  if (result === 'ok') {
    sfx.coin();
    say(world, 'Upgrade terpasang. Rasakan bedanya di lemparan berikutnya!', 2.6);
  } else if (result === 'max') {
    sfx.denied();
    say(world, 'Sudah tingkat tertinggi.', 1.8);
  } else {
    sfx.denied();
    say(world, 'Koin tidak cukup — jual ikan dulu (S).', 2.2);
  }
}

function handleAction(action) {
  ensureAudio();
  if (action === 'p') {
    world.paused = !world.paused;
    return;
  }
  if (action === 'm') {
    setMuted(!isMuted());
    say(world, isMuted() ? 'Suara mati.' : 'Suara menyala.', 1.4);
    return;
  }
  if (world.paused) return;

  if (action === 'l') world.overlay = world.overlay === 'log' ? null : 'log';
  else if (action === 'b') world.overlay = world.overlay === 'shop' ? null : 'shop';
  else if (action === 'h') world.overlay = world.overlay === 'help' ? null : 'help';
  else if (action === 'escape') world.overlay = null;
  else if (action === 'r' && (world.mode === 'summary' || world.overlay === null)) restartDay();
  else if (world.overlay === 'shop') handleShopKey(action);
  else if (world.overlay) return;
  else if (action === 'a' || action === 'arrowleft') world.aimX = clamp(world.aimX - 46, 470, maxCastX(world));
  else if (action === 'd' || action === 'arrowright') world.aimX = clamp(world.aimX + 46, 470, maxCastX(world));
  else if (action === 'press') {
    if (world.mode === 'aim') beginCharge();
    else if (world.mode === 'bite') hookFish();
    else if (world.mode === 'caught') endFightToAim(null);
  } else if (action === 'release') {
    if (world.mode === 'charging') releaseCast();
  }
}

function update(dt) {
  world.animT += dt;
  if (world.messageT > 0) world.messageT -= dt;
  updateAmbientFish(world, dt);
  updateEffects(world, dt);

  if (world.mode !== 'summary' && !world.overlay) {
    world.dayT += dt / DAY_SECONDS;
    if (world.dayT >= 1) {
      world.dayT = 1;
      finishDay(world);
      sfx.dayEnd();
      return;
    }
  }

  switch (world.mode) {
    case 'aim':
      world.aimX = clamp(input.mouseX, 470, maxCastX(world));
      break;
    case 'charging':
      world.power += world.powerDir * 96 * dt;
      if (world.power >= 100) { world.power = 100; world.powerDir = -1; }
      if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
      break;
    case 'flying': {
      world.lure.x += world.lure.vx * dt;
      world.lure.y += world.lure.vy * dt;
      world.lure.vy += 920 * dt;
      if (world.lure.y >= VIEW.waterY + 4 && world.lure.vy > 0) landLure();
      break;
    }
    case 'waiting': {
      world.lure.bobPhase += dt * 3.2;
      world.lure.y = VIEW.waterY + 6 + Math.sin(world.lure.bobPhase) * 3;
      world.waitingFor -= dt;
      world.nibbleT -= dt;
      if (world.nibbleT <= 0 && world.waitingFor > 0.7) {
        world.nibbles += 1;
        world.nibbleT = world.rng.range(0.8, 1.7);
        world.ripples.push({ x: world.lure.x, y: VIEW.waterY + 8, r: 6, maxR: 46, life: 0.9 });
        sfx.nibble();
      }
      if (world.waitingFor <= 0) startBite();
      break;
    }
    case 'bite':
      world.lure.y = VIEW.waterY + 10 + Math.sin(world.animT * 22) * 4;
      world.biteWindow -= dt;
      if (world.biteWindow <= 0) {
        world.escaped += 1;
        sfx.escape();
        endFightToAim('Terlambat menyentak — ikan membawa pergi umpannya.');
      }
      break;
    case 'fight': {
      const event = updateFight(world, dt, input.held);
      if (input.held && world.fight && world.fight.reelClickT <= 0) {
        world.fight.reelClickT = 0.09;
        sfx.reelClick();
      }
      if (world.fight && world.fight.strain > 0.55 && world.rng.chance(dt * 3)) sfx.strainCreak();
      if (event) handleFightEvent(event);
      break;
    }
    case 'caught':
      world.caughtT -= dt;
      if (world.caughtT <= 0) endFightToAim(null);
      break;
    default:
      break;
  }
}

// Scene screenshot: dunia dibekukan pada pose yang dirancang.
const shotName = params.get('shot');
const shotMode = shotName ? applyShotScene(world, shotName) : false;
if (!shotMode) say(world, 'Hari yang indah di Dermaga Bintang. Lempar umpanmu!', 3.4);

let lastTime = performance.now();
function frame(now) {
  const dt = clamp((now - lastTime) / 1000, 0, 0.033);
  lastTime = now;
  for (const action of input.drain()) {
    if (!shotMode) handleAction(action);
  }
  if (!shotMode && !world.paused) update(dt);
  drawScene(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
