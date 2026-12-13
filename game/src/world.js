// State permainan: hari, koin, keranjang ikan, log tangkapan, upgrade.
// Berkas ini tidak menggambar apa pun; render.js membaca state ini.

import { BAITS, DAY_SECONDS, DAY_TARGET, PHASES, UPGRADES, speciesById } from './config.js';
import { clamp, makeRng } from './random.js';

export function createWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    mode: 'aim', // aim | charging | flying | waiting | bite | fight | caught | summary
    overlay: null, // null | 'log' | 'shop' | 'help'
    paused: false,
    dayT: 0.62, // mulai menjelang sore supaya senja cepat terlihat
    dayOver: false,
    coins: 40,
    basket: [], // ikan belum dijual: {speciesId, name, kg, value, rarity, phase}
    log: [], // semua tangkapan hari ini, termasuk yang sudah dijual
    soldValue: 0,
    escaped: 0,
    snapped: 0,
    upgrades: { rod: 0, reel: 0, bait: 0 },
    aimX: 820, // titik sasaran lemparan (koordinat canvas)
    power: 0,
    powerDir: 1,
    lure: { x: 0, y: 0, vx: 0, vy: 0, bobPhase: 0 },
    castFrom: { x: 338, y: 292 },
    waitingFor: 0, // hitung mundur sampai ikan menggigit
    nibbles: 0,
    biteWindow: 0,
    hooked: null, // ikan yang sedang dilawan (objek dari fish.js)
    fight: null, // {distance, tension, strain, surgeT, surgeKind, reelHeld}
    lastCatch: null,
    message: '',
    messageT: 0,
    particles: [],
    ripples: [],
    ambientFish: [],
    clouds: [],
    birds: [],
    stars: [],
    animT: 0,
    shotName: null,
    showMiniLog: false,
    summary: null,
  };
}

export function phaseAt(dayT) {
  let current = PHASES[0];
  for (const phase of PHASES) {
    if (dayT >= phase.at) current = phase;
  }
  return current;
}

// Pasangan fase + faktor campuran untuk gradien langit yang mulus.
export function phaseBlend(dayT) {
  for (let i = 0; i < PHASES.length; i++) {
    const a = PHASES[i];
    const b = PHASES[(i + 1) % PHASES.length];
    const bAt = i + 1 < PHASES.length ? b.at : 1;
    if (dayT >= a.at && dayT < bAt) {
      const span = Math.max(0.0001, bAt - a.at);
      // Campur hanya di 35% terakhir fase agar warna fase terasa tegas.
      const local = (dayT - a.at) / span;
      const mix = clamp((local - 0.65) / 0.35, 0, 1);
      return { a, b, mix, label: a.label };
    }
  }
  return { a: PHASES[0], b: PHASES[1], mix: 0, label: PHASES[0].label };
}

export function clockLabel(dayT) {
  // Hari mancing berjalan 05:30 sampai 21:30.
  const minutes = 5.5 * 60 + dayT * 16 * 60;
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function basketValue(world) {
  return world.basket.reduce((sum, fish) => sum + fish.value, 0);
}

export function dayValue(world) {
  return world.soldValue + basketValue(world);
}

export function catchCount(world) {
  return world.log.length;
}

export function bestCatch(world) {
  let best = null;
  for (const entry of world.log) {
    if (!best || entry.value > best.value) best = entry;
  }
  return best;
}

export function recordCatch(world, species, kg) {
  const value = Math.max(1, Math.round(kg * species.pricePerKg));
  const entry = {
    speciesId: species.id,
    name: species.name,
    rarity: species.rarity,
    rarityColor: species.rarityColor,
    kg: Math.round(kg * 100) / 100,
    value,
    phase: phaseAt(world.dayT).label,
    clock: clockLabel(world.dayT),
  };
  world.basket.push(entry);
  world.log.push(entry);
  world.lastCatch = entry;
  return entry;
}

export function sellBasket(world) {
  const value = basketValue(world);
  if (value <= 0) return 0;
  world.coins += value;
  world.soldValue += value;
  world.basket = [];
  return value;
}

export function upgradePrice(world, upgradeId) {
  const def = UPGRADES.find((u) => u.id === upgradeId);
  const level = world.upgrades[upgradeId];
  if (!def || level >= def.prices.length) return null;
  return def.prices[level];
}

// Mengembalikan 'ok' | 'max' | 'poor'.
export function buyUpgrade(world, upgradeId) {
  const price = upgradePrice(world, upgradeId);
  if (price === null) return 'max';
  if (world.coins < price) return 'poor';
  world.coins -= price;
  world.upgrades[upgradeId] += 1;
  return 'ok';
}

export function baitDef(world) {
  return BAITS[world.upgrades.bait];
}

export function safeTensionMax(world) {
  return 72 + world.upgrades.rod * 6;
}

export function reelSpeed(world) {
  return 15 * (1 + world.upgrades.reel * 0.22);
}

export function maxCastX(world) {
  return 1120 + world.upgrades.rod * 30;
}

export function finishDay(world) {
  world.dayOver = true;
  world.mode = 'summary';
  const value = dayValue(world);
  const stars = value >= DAY_TARGET * 1.6 ? 3 : value >= DAY_TARGET ? 2 : value >= DAY_TARGET * 0.45 ? 1 : 0;
  world.summary = {
    value,
    target: DAY_TARGET,
    stars,
    count: catchCount(world),
    best: bestCatch(world),
    escaped: world.escaped,
    snapped: world.snapped,
  };
  return world.summary;
}

export function say(world, text, seconds = 2.6) {
  world.message = text;
  world.messageT = seconds;
}

export function speciesOfEntry(entry) {
  return speciesById(entry.speciesId);
}

export { DAY_SECONDS };
