// Scene screenshot deterministik lewat ?shot=cover|fight|log|shop.
// Setiap scene memakai data tangkapan contoh yang sama supaya HUD,
// log, dan toko menunjukkan nilai hari yang konsisten.

import { VIEW, speciesById } from './config.js';
import { startFight } from './fish.js';

function addExampleCatch(world, speciesId, kg, clock, phase, sold) {
  const species = speciesById(speciesId);
  const entry = {
    speciesId,
    name: species.name,
    rarity: species.rarity,
    rarityColor: species.rarityColor,
    kg,
    value: Math.max(1, Math.round(kg * species.pricePerKg)),
    phase,
    clock,
  };
  world.log.push(entry);
  if (sold) world.soldValue += entry.value;
  else world.basket.push(entry);
  return entry;
}

function seedExampleDay(world) {
  addExampleCatch(world, 'sirip-perak', 0.62, '08:14', 'Pagi', true);
  addExampleCatch(world, 'belanak-awan', 0.94, '10:02', 'Siang', true);
  addExampleCatch(world, 'gabus-batu', 1.87, '13:47', 'Siang', true);
  addExampleCatch(world, 'koi-langit', 1.62, '15:20', 'Siang', true);
  addExampleCatch(world, 'puyu-kaca', 0.38, '16:05', 'Sore', false);
  addExampleCatch(world, 'belida-senja', 1.96, '17:12', 'Sore', false);
  addExampleCatch(world, 'toman-kristal', 2.64, '17:48', 'Sore', false);
  world.coins = 186;
  world.upgrades = { rod: 1, reel: 1, bait: 1 };
  world.animT = 12.34;
  world.message = '';
  world.messageT = 0;
}

function poseFight(world, speciesId, { tension, distance, strain, jumpHeight }) {
  const species = speciesById(speciesId);
  world.lure.x = 892;
  world.lure.y = VIEW.waterY + 6;
  startFight(world, species);
  world.fight.tension = tension;
  world.fight.distance = distance;
  world.fight.strain = strain;
  world.fight.jumpHeight = jumpHeight;
  world.fight.fishX = 392 + (world.lure.x - 392) * (distance / 100);
  world.fight.fishY = VIEW.waterY + 26 - jumpHeight;
  // Cipratan beku di sekitar ikan yang melompat.
  for (let i = 0; i < 26; i++) {
    world.particles.push({
      x: world.fight.fishX + world.rng.range(-56, 56),
      y: VIEW.waterY + world.rng.range(-6, 8),
      vx: 0, vy: 0,
      life: 0.7, maxLife: 0.8,
      size: world.rng.range(2.4, 5.4),
      kind: 'drop',
    });
  }
  world.ripples.push({ x: world.fight.fishX, y: VIEW.waterY + 10, r: 58, maxR: 110, life: 0.85 });
  world.ripples.push({ x: world.fight.fishX, y: VIEW.waterY + 12, r: 30, maxR: 80, life: 0.95 });
}

export function applyShotScene(world, shotName) {
  seedExampleDay(world);
  world.shotName = shotName;
  switch (shotName) {
    case 'cover':
      // Momen ikan tersangkut di ujung senar + HUD + panel log ringkas.
      world.dayT = 0.74;
      poseFight(world, 'belida-senja', { tension: 57, distance: 52, strain: 0, jumpHeight: 88 });
      world.showMiniLog = true;
      break;
    case 'fight':
      world.dayT = 0.8;
      poseFight(world, 'toman-kristal', { tension: 83, distance: 41, strain: 0.42, jumpHeight: 118 });
      break;
    case 'log':
      world.dayT = 0.78;
      world.mode = 'aim';
      world.overlay = 'log';
      break;
    case 'shop':
      world.dayT = 0.7;
      world.mode = 'aim';
      world.overlay = 'shop';
      break;
    default:
      world.shotName = null;
      return false;
  }
  return true;
}
