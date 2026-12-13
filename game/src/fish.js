// Perilaku ikan: ikan ambient yang berenang di bawah permukaan,
// pemilihan spesies yang menggigit, dan minigame fight (tension).

import { SPECIES, VIEW } from './config.js';
import { clamp, lerp } from './random.js';
import { baitDef, phaseAt, reelSpeed, safeTensionMax } from './world.js';

const RARITY_WEIGHT = { Biasa: 1, 'Tidak Biasa': 0.55, Langka: 0.3, Epik: 0.16, Legendaris: 0.07 };

export function spawnAmbientFish(world) {
  const rng = world.rng;
  world.ambientFish = [];
  for (let i = 0; i < 15; i++) {
    const species = rng.weighted(SPECIES, (s) => s.phaseWeights[phaseAt(world.dayT).id] * RARITY_WEIGHT[s.rarity]);
    world.ambientFish.push({
      species,
      x: rng.range(360, VIEW.width - 40),
      y: VIEW.waterY + 40 + species.depth * 200 + rng.range(-18, 18),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(14, 42) * (1.2 - species.scale * 0.25),
      wiggle: rng.range(0, Math.PI * 2),
      curious: 0,
    });
  }
}

export function updateAmbientFish(world, dt) {
  const lureInWater = world.mode === 'waiting' || world.mode === 'bite';
  for (const fish of world.ambientFish) {
    fish.wiggle += dt * (4 + fish.speed * 0.06);
    let vx = fish.dir * fish.speed;
    if (lureInWater && Math.abs(fish.x - world.lure.x) < 260 && fish.curious > 0) {
      // Ikan penasaran mendekati umpan, lalu berputar di dekatnya.
      const dx = world.lure.x - fish.x;
      vx = clamp(dx * 0.9, -70, 70);
      fish.dir = dx >= 0 ? 1 : -1;
      fish.y += clamp(world.lure.y + 26 - fish.y, -30 * dt, 30 * dt);
    } else {
      const homeY = VIEW.waterY + 40 + fish.species.depth * 200;
      fish.y += clamp(homeY - fish.y, -12 * dt, 12 * dt);
    }
    fish.x += vx * dt;
    if (fish.x < 330) { fish.x = 330; fish.dir = 1; }
    if (fish.x > VIEW.width - 30) { fish.x = VIEW.width - 30; fish.dir = -1; }
    if (fish.curious > 0) fish.curious -= dt;
  }
}

// Spesies yang menggigit dipengaruhi fase hari, tingkatan umpan,
// dan seberapa jauh lemparan (air dalam di kanan = ikan besar).
export function chooseBitingSpecies(world) {
  const phaseId = phaseAt(world.dayT).id;
  const bait = baitDef(world);
  const depthFactor = clamp((world.lure.x - 460) / 700, 0, 1);
  return world.rng.weighted(SPECIES, (species) => {
    const phaseWeight = species.phaseWeights[phaseId];
    if (phaseWeight <= 0) return 0;
    const rarityBoost = species.rarity === 'Biasa' ? 1 : 1 + bait.rareBonus;
    const depthMatch = 0.45 + depthFactor * species.scale * 0.75;
    return phaseWeight * RARITY_WEIGHT[species.rarity] * rarityBoost * depthMatch;
  });
}

export function rollWeight(world, species) {
  // Berat condong ke kecil; sesekali dapat yang gemuk.
  const t = Math.pow(world.rng.next(), 1.35);
  return lerp(species.minKg, species.maxKg, t);
}

export function startFight(world, species) {
  world.hooked = species;
  world.fight = {
    distance: 76,
    tension: 34,
    strain: 0,
    surgeT: world.rng.range(0.8, 1.6),
    surgeLeft: 0,
    pull: 0,
    fishX: world.lure.x,
    fishY: world.lure.y + 30,
    jumpT: 0,
    jumpHeight: 0,
    elapsed: 0,
    reelClickT: 0,
  };
  world.mode = 'fight';
}

function surgeProfile(species, rng) {
  switch (species.surge) {
    case 'burst':
      return { wait: rng.range(1.8, 3.2), duration: rng.range(0.8, 1.3), pull: 34 + species.strength * 30 };
    case 'sneaky':
      return { wait: rng.range(2.6, 4.4), duration: rng.range(0.5, 0.9), pull: 44 + species.strength * 36 };
    case 'royal':
      return { wait: rng.range(1.2, 2.2), duration: rng.range(1.0, 1.7), pull: 40 + species.strength * 38 };
    default: // steady
      return { wait: rng.range(2.4, 4.0), duration: rng.range(0.7, 1.1), pull: 16 + species.strength * 22 };
  }
}

// Memajukan fight satu langkah. Mengembalikan kejadian:
// 'caught' | 'snapped' | 'escaped' | 'jump' | null.
export function updateFight(world, dt, reelHeld) {
  const fight = world.fight;
  const species = world.hooked;
  if (!fight || !species) return null;
  fight.elapsed += dt;

  // Jadwal tarikan (surge) ikan.
  let event = null;
  if (fight.surgeLeft > 0) {
    fight.surgeLeft -= dt;
    if (fight.surgeLeft <= 0) fight.pull = 0;
  } else {
    fight.surgeT -= dt;
    if (fight.surgeT <= 0) {
      const profile = surgeProfile(species, world.rng);
      fight.surgeLeft = profile.duration;
      fight.pull = profile.pull;
      fight.surgeT = profile.wait;
      if (world.rng.chance(0.45 + species.strength * 0.3)) {
        fight.jumpT = 0.75;
        event = 'jump';
      }
    }
  }

  const safeMax = safeTensionMax(world);
  if (reelHeld) {
    const gain = reelSpeed(world) * (1 - species.strength * 0.38);
    fight.distance -= gain * dt;
    fight.tension += (13 + species.strength * 20 + fight.pull * 0.85) * dt;
    fight.reelClickT -= dt;
  } else {
    fight.tension -= 36 * dt;
    // Ikan menarik menjauh saat surge; di luar surge ia hanya berenang pelan.
    fight.distance += (fight.pull > 0 ? fight.pull * 0.42 : 1.6) * dt;
  }
  fight.tension = clamp(fight.tension, 0, 100);
  fight.distance = clamp(fight.distance, 0, 100);

  // Strain menumpuk bila tension melewati zona aman; senar putus di 1.
  if (fight.tension > safeMax) {
    fight.strain += (fight.tension - safeMax) * dt * 0.045;
  } else if (fight.tension < 48) {
    fight.strain = Math.max(0, fight.strain - dt * 0.25);
  }

  // Posisi ikan: dari titik lemparan menuju dermaga mengikuti distance.
  const dockX = 392;
  fight.fishX = lerp(dockX, world.lure.x, fight.distance / 100);
  if (fight.jumpT > 0) {
    fight.jumpT -= dt;
    const p = 1 - Math.max(0, fight.jumpT) / 0.75;
    fight.jumpHeight = Math.sin(p * Math.PI) * (70 + species.scale * 36);
  } else {
    fight.jumpHeight = 0;
  }
  fight.fishY = VIEW.waterY + 34 - fight.jumpHeight + Math.sin(world.animT * 7) * 5;

  if (fight.strain >= 1) return 'snapped';
  if (fight.distance >= 100 && fight.elapsed > 2) return 'escaped';
  if (fight.distance <= 0) return 'caught';
  return event;
}

export function spawnSplash(world, x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x: x + world.rng.range(-8, 8),
      y,
      vx: world.rng.range(-90, 90) * power,
      vy: world.rng.range(-230, -60) * power,
      life: world.rng.range(0.35, 0.8),
      maxLife: 0.8,
      size: world.rng.range(2, 5),
      kind: 'drop',
    });
  }
  world.ripples.push({ x, y: y + 4, r: 8, maxR: 74 * power, life: 1 });
}

export function spawnSparkles(world, x, y, count = 26) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x, y,
      vx: world.rng.range(-150, 150),
      vy: world.rng.range(-210, -30),
      life: world.rng.range(0.5, 1.1),
      maxLife: 1.1,
      size: world.rng.range(2, 4.5),
      kind: 'spark',
    });
  }
}

export function updateEffects(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'drop' ? 620 : 260) * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const r of world.ripples) {
    r.life -= dt * 0.8;
    r.r += dt * 88;
  }
  world.ripples = world.ripples.filter((r) => r.life > 0 && r.r < r.maxR + 30);
}
