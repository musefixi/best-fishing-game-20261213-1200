// Menggambar seluruh adegan di canvas 2D: langit per fase hari,
// air danau, dermaga, nelayan, ikan, HUD, dan panel log/toko.
// Semua art prosedural — tidak ada berkas gambar.

import { DAY_TARGET, UPGRADES, VIEW } from './config.js';
import { clamp, lerp } from './random.js';
import {
  basketValue, bestCatch, catchCount, clockLabel, dayValue,
  phaseBlend, safeTensionMax, upgradePrice,
} from './world.js';

const W = VIEW.width;
const H = VIEW.height;
const WATER_Y = VIEW.waterY;
const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(lerp(ca[0], cb[0], t));
  const g = Math.round(lerp(ca[1], cb[1], t));
  const bl = Math.round(lerp(ca[2], cb[2], t));
  return `rgb(${r},${g},${bl})`;
}

function blendedPalette(world) {
  const { a, b, mix, label } = phaseBlend(world.dayT);
  const out = { label, mix };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterDeep', 'hill']) {
    out[key] = mixColor(a[key], b[key], mix);
  }
  out.sunY = lerp(a.sunY, b.sunY, mix);
  out.glow = lerp(a.glow, b.glow, mix);
  out.night = label === 'Malam' ? 1 - mix * 0.6 : label === 'Sore' ? mix * 0.35 : 0;
  return out;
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

function panel(ctx, x, y, w, h, fill = 'rgba(12,22,38,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 18);
  ctx.strokeStyle = 'rgba(255,213,79,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 20, color = '#fff', bold = false, align = 'left' } = {}) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  // Bintang muncul saat malam.
  if (pal.night > 0.05) {
    ctx.save();
    for (const star of world.stars) {
      const tw = 0.55 + 0.45 * Math.sin(world.animT * 2 + star.phase);
      ctx.globalAlpha = pal.night * tw;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Matahari (atau bulan saat malam) dengan cahaya lembut.
  const sunX = 742;
  const sunY = pal.sunY;
  const glowR = 130 + pal.glow * 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, glowR);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha = 0.35 + pal.glow * 0.4;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - glowR, sunY - glowR, glowR * 2, glowR * 2);
  ctx.restore();
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, pal.label === 'Malam' ? 34 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (pal.label === 'Malam') {
    ctx.fillStyle = 'rgba(180,190,210,0.5)';
    for (const [dx, dy, r] of [[-10, -6, 7], [12, 8, 5], [4, -16, 4]]) {
      ctx.beginPath();
      ctx.arc(sunX + dx, sunY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Awan melayang pelan.
  ctx.save();
  ctx.fillStyle = pal.label === 'Malam'
    ? 'rgba(40,52,92,0.8)'
    : pal.label === 'Sore'
      ? 'rgba(255,205,178,0.72)'
      : 'rgba(255,255,255,0.68)';
  for (const cloud of world.clouds) {
    const cx = ((cloud.x + world.animT * cloud.speed) % (W + 320)) - 160;
    for (const puff of cloud.puffs) {
      ctx.beginPath();
      ctx.ellipse(cx + puff.dx, cloud.y + puff.dy, puff.r * 1.5, puff.r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Burung jauh berbentuk lengkung kecil.
  ctx.save();
  ctx.strokeStyle = pal.label === 'Malam' ? 'rgba(200,210,240,0.7)' : 'rgba(38,50,74,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const bird of world.birds) {
    const bx = ((bird.x + world.animT * bird.speed) % (W + 160)) - 80;
    const by = bird.y + Math.sin(world.animT * 1.4 + bird.phase) * 7;
    const flap = Math.sin(world.animT * 7 + bird.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  ctx.restore();

  // Bukit dan pepohonan di seberang danau.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(220, WATER_Y - 128, 470, WATER_Y - 62);
  ctx.quadraticCurveTo(700, WATER_Y - 150, 950, WATER_Y - 78);
  ctx.quadraticCurveTo(1140, WATER_Y - 132, W, WATER_Y - 70);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#10231a';
  for (let i = 0; i < 26; i++) {
    const tx = 380 + i * 36 + Math.sin(i * 7.3) * 9;
    const ty = WATER_Y - 44 - Math.abs(Math.sin(i * 2.1)) * 46;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 34);
    ctx.lineTo(tx - 11, ty + 8);
    ctx.lineTo(tx + 11, ty + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Pantulan matahari/bulan yang berkilau di permukaan.
  ctx.save();
  ctx.globalAlpha = 0.16 + pal.glow * 0.26;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 24; i++) {
    const yy = WATER_Y + 14 + i * 10;
    const spread = 18 + i * 4.2;
    const wob = Math.sin(world.animT * 2.4 + i * 1.7) * (8 + i * 0.8);
    const flicker = Math.abs(Math.sin(i * 3.1 + world.animT * 1.3));
    if (flicker < 0.22) continue; // celah acak supaya tidak seperti tangga
    const len = spread * (0.35 + 0.55 * flicker);
    roundRect(ctx, 742 + wob - len / 2, yy, len, 3.6, 2);
    ctx.fill();
  }
  ctx.restore();

  // Garis permukaan dan riak kecil.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.02 + world.animT * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 18; i++) {
    const rx = (i * 173 + Math.sin(world.animT * 0.7 + i) * 22 + W) % W;
    const ry = WATER_Y + 26 + ((i * 47) % 210);
    const len = 26 + (i % 5) * 13;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + len, ry);
    ctx.stroke();
  }
  ctx.restore();

  // Tanaman air dan batu di dasar.
  ctx.save();
  ctx.strokeStyle = 'rgba(46,125,107,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const bx = 420 + i * 62 + Math.sin(i * 5.7) * 14;
    const sway = Math.sin(world.animT * 1.6 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(bx, H - 6);
    ctx.quadraticCurveTo(bx + sway, H - 62, bx + sway * 1.7, H - 108 - (i % 4) * 16);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,34,52,0.55)';
  for (const [rx, rw] of [[520, 90], [760, 130], [1040, 100], [1200, 80]]) {
    ctx.beginPath();
    ctx.ellipse(rx, H - 12, rw / 2, 24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Riak dari cipratan dan umpan.
  ctx.save();
  for (const ripple of world.ripples) {
    ctx.globalAlpha = Math.max(0, ripple.life) * 0.65;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Menggambar satu ikan dari bentuk prosedural: badan, ekor bergoyang,
// sirip, garis corak, mata. dir = 1 menghadap kanan, -1 ke kiri.
export function drawFishShape(ctx, x, y, species, scale, dir, wiggle, alpha = 1, angle = 0) {
  const len = 78 * scale;
  const hgt = 32 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  // Ekor segitiga yang bergoyang mengikuti wiggle.
  const tailSwing = Math.sin(wiggle) * hgt * 0.34;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.68, -hgt * 0.52 + tailSwing);
  ctx.lineTo(-len * 0.6, tailSwing * 0.4);
  ctx.lineTo(-len * 0.68, hgt * 0.52 + tailSwing);
  ctx.closePath();
  ctx.fill();

  // Sirip punggung; Raja Senja mendapat mahkota emas bertiga.
  ctx.beginPath();
  if (species.id === 'raja-senja') {
    ctx.fillStyle = '#ffb300';
    for (let i = 0; i < 3; i++) {
      const cx = -len * 0.12 + i * len * 0.14;
      ctx.moveTo(cx - len * 0.06, -hgt * 0.42);
      ctx.lineTo(cx, -hgt * 0.95);
      ctx.lineTo(cx + len * 0.06, -hgt * 0.42);
    }
  } else {
    ctx.moveTo(-len * 0.22, -hgt * 0.4);
    ctx.quadraticCurveTo(0, -hgt * 0.95, len * 0.2, -hgt * 0.38);
    ctx.quadraticCurveTo(0, -hgt * 0.55, -len * 0.22, -hgt * 0.4);
  }
  ctx.fill();

  // Badan.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.72, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.58, -len * 0.12, -hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.44, -hgt * 0.34, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.44, hgt * 0.34, -len * 0.12, hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.58, len * 0.5, 0);
  ctx.fill();

  // Corak garis miring.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = species.stripe;
  ctx.globalAlpha = alpha * 0.75;
  for (let i = 0; i < 3; i++) {
    const sx = len * (0.16 - i * 0.2);
    ctx.beginPath();
    ctx.moveTo(sx, -hgt * 0.55);
    ctx.lineTo(sx + len * 0.09, -hgt * 0.55);
    ctx.lineTo(sx - len * 0.03, hgt * 0.55);
    ctx.lineTo(sx - len * 0.12, hgt * 0.55);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sirip samping.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.08, hgt * 0.2, len * 0.13, hgt * 0.16, 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Kumis panjang khusus Patin Bulan.
  if (species.id === 'patin-bulan') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.4 * scale;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, hgt * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.72, hgt * 0.3 * s, len * 0.86, hgt * 0.12 * s);
      ctx.stroke();
    }
  }

  // Mata dan mulut.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.34, -hgt * 0.14, hgt * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.arc(len * 0.37, -hgt * 0.14, hgt * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,46,0.65)';
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.arc(len * 0.47, hgt * 0.06, hgt * 0.09, Math.PI * 0.7, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function rodTip(world) {
  const bend = world.mode === 'fight'
    ? clamp(world.fight.tension / 100, 0, 1) * 54
    : world.mode === 'charging'
      ? world.power * 0.32
      : world.mode === 'waiting' || world.mode === 'bite'
        ? 12
        : 0;
  return { x: 362 - bend * 0.35, y: 258 + bend, bend };
}

function drawDockAndAngler(ctx, world, pal) {
  const deckY = WATER_Y - 30;
  // Tiang dermaga masuk ke air.
  ctx.fillStyle = '#5d4037';
  for (const px of [36, 150, 268, 344]) {
    ctx.fillRect(px, deckY + 10, 18, 168);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px, WATER_Y + 2, 18, 4);
    ctx.fillStyle = '#5d4037';
  }
  // Papan dermaga.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#8d6e63' : '#795548';
    ctx.fillRect(-10 + i * 4, deckY + i * 3, 386 - i * 8, 13);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 24; x < 370; x += 46) ctx.fillRect(x, deckY, 3, 16);

  // Lentera dermaga menyala saat sore/malam.
  const lanternGlow = pal.label === 'Sore' || pal.label === 'Malam' ? 1 : 0.15;
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(52, deckY - 96, 8, 96);
  ctx.fillRect(38, deckY - 104, 36, 8);
  const lg = ctx.createRadialGradient(56, deckY - 82, 4, 56, deckY - 82, 78);
  lg.addColorStop(0, 'rgba(255,196,64,0.95)');
  lg.addColorStop(1, 'rgba(255,196,64,0)');
  ctx.save();
  ctx.globalAlpha = lanternGlow;
  ctx.fillStyle = lg;
  ctx.fillRect(-24, deckY - 162, 160, 160);
  ctx.restore();
  ctx.fillStyle = lanternGlow > 0.5 ? '#ffca28' : '#ffe9a8';
  roundRect(ctx, 44, deckY - 96, 24, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#4e342e';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Ember ikan dan peti kayu.
  ctx.fillStyle = '#546e7a';
  ctx.beginPath();
  ctx.moveTo(118, deckY - 34);
  ctx.lineTo(158, deckY - 34);
  ctx.lineTo(152, deckY);
  ctx.lineTo(124, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.fillRect(116, deckY - 38, 44, 7);
  ctx.fillStyle = '#a1887f';
  ctx.fillRect(16, deckY - 42, 52, 42);
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, deckY - 42, 52, 42);
  ctx.beginPath();
  ctx.moveTo(16, deckY - 42);
  ctx.lineTo(68, deckY);
  ctx.moveTo(68, deckY - 42);
  ctx.lineTo(16, deckY);
  ctx.stroke();

  // Nelayan: sepatu bot, celana, jaket, kepala, topi lebar.
  const ax = 232;
  const feetY = deckY;
  const bob = Math.sin(world.animT * 2) * 1.6;
  const lean = world.mode === 'fight' ? -7 : world.mode === 'charging' ? -4 : 0;
  ctx.save();
  ctx.translate(ax + lean, feetY + bob);
  ctx.fillStyle = '#37474f'; // bot
  ctx.fillRect(-24, -14, 26, 14);
  ctx.fillRect(8, -14, 26, 14);
  ctx.fillStyle = '#4a6b8a'; // celana
  ctx.fillRect(-20, -58, 17, 46);
  ctx.fillRect(6, -58, 17, 46);
  ctx.fillStyle = '#e2703a'; // jaket oranye
  roundRect(ctx, -27, -118, 58, 66, 14);
  ctx.fill();
  ctx.fillStyle = '#c65a2a';
  ctx.fillRect(-27, -70, 58, 8);
  ctx.fillStyle = '#ffd54f'; // syal
  ctx.fillRect(-14, -124, 34, 12);
  ctx.fillStyle = '#f2c49b'; // kepala
  ctx.beginPath();
  ctx.arc(2, -140, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202e'; // mata + senyum
  ctx.beginPath();
  ctx.arc(13, -143, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(12, -132, 8, Math.PI * 0.15, Math.PI * 0.75);
  ctx.stroke();
  ctx.fillStyle = '#f4c542'; // topi nelayan
  ctx.beginPath();
  ctx.ellipse(0, -158, 40, 10, -0.06, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -22, -182, 44, 28, 10);
  ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.fillRect(-22, -162, 44, 8);
  ctx.restore();

  // Lengan memegang joran + joran melengkung mengikuti beban.
  const tip = rodTip(world);
  const handX = ax + 34 + lean;
  const handY = deckY - 96 + bob;
  ctx.strokeStyle = '#e2703a';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 18 + lean, deckY - 104 + bob);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(handX, handY, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 20);
  ctx.quadraticCurveTo(handX + 46, handY - 66, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(handX + 30, handY - 48);
  ctx.quadraticCurveTo(handX + 66, handY - 92, tip.x, tip.y);
  ctx.stroke();
  // Reel kecil di pangkal joran.
  ctx.fillStyle = '#37474f';
  ctx.beginPath();
  ctx.arc(handX + 2, handY + 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(handX + 2, handY + 16, 4.5, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function drawLineAndLure(ctx, world, tip) {
  const mode = world.mode;
  if (mode === 'aim' || mode === 'charging' || mode === 'summary') {
    // Umpan menggantung di ujung joran.
    const swing = Math.sin(world.animT * 2.6) * 7;
    const lx = tip.x + swing;
    const ly = tip.y + 58;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    drawBobber(ctx, lx, ly);
    if (mode === 'aim' || mode === 'charging') drawAimMarker(ctx, world);
    return;
  }

  let endX = world.lure.x;
  let endY = world.lure.y;
  if (mode === 'fight' && world.fight) {
    endX = world.fight.fishX + 26;
    endY = world.fight.fishY - 8;
  }
  if (mode === 'caught' && world.lastCatch) {
    endX = 470;
    endY = WATER_Y - 128;
  }

  // Senar melengkung; makin tegang makin lurus dan kemerahan.
  const tension = mode === 'fight' && world.fight ? world.fight.tension : 18;
  const sag = clamp(120 - tension * 1.15, 6, 120);
  ctx.strokeStyle = tension > safeTensionMax(world) ? 'rgba(255,82,82,0.95)' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = mode === 'fight' ? 2.6 : 1.9;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag * 0.4, endX, endY);
  ctx.stroke();

  if (mode === 'flying' || mode === 'waiting' || mode === 'bite') {
    drawBobber(ctx, world.lure.x, world.lure.y);
  }
  if (mode === 'bite') {
    // Tanda seru besar: saatnya menyentak!
    const pulse = 1 + Math.sin(world.animT * 16) * 0.14;
    ctx.save();
    ctx.translate(world.lure.x, world.lure.y - 74);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, '!', 0, 2, { size: 40, bold: true, align: 'center' });
    ctx.restore();
    text(ctx, 'SENTAK!', world.lure.x, world.lure.y - 122, {
      size: 26, bold: true, align: 'center', color: '#ffe082',
    });
  }
}

function drawBobber(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.arc(0, -2, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-2, -22, 4, 13);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(0, -24, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAimMarker(ctx, world) {
  const x = world.aimX;
  ctx.save();
  ctx.globalAlpha = 0.75 + Math.sin(world.animT * 5) * 0.2;
  ctx.strokeStyle = '#ffe082';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 8, 42, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 8, 18, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const depthLabel = x > 920 ? 'air dalam' : x > 680 ? 'air sedang' : 'air dangkal';
  text(ctx, depthLabel, x, WATER_Y + 38, { size: 17, bold: true, align: 'center', color: '#ffe082' });
}

function drawParticles(ctx, world) {
  ctx.save();
  for (const p of world.particles) {
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.kind === 'spark' ? '#ffd54f' : '#e3f2fd';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function hintForMode(world) {
  if (world.overlay === 'shop') return 'Toko: tekan 1/2/3 untuk beli upgrade • S jual semua ikan • B/Esc tutup';
  if (world.overlay === 'log') return 'Log tangkapan • L/Esc tutup • B buka toko';
  if (world.overlay === 'help') return 'H/Esc tutup bantuan';
  switch (world.mode) {
    case 'aim': return 'Mouse / A-D pilih titik • TAHAN klik atau Space untuk mengisi tenaga';
    case 'charging': return 'Lepaskan untuk melempar! Zona kuning = jarak terbaik';
    case 'flying': return 'Umpan meluncur…';
    case 'waiting': return 'Menunggu gigitan… perhatikan pelampung • L log • B toko';
    case 'bite': return 'SEKARANG! Klik / Space untuk menyentak kail!';
    case 'fight': return 'TAHAN klik/Space untuk menggulung • lepaskan saat tension masuk zona merah!';
    case 'caught': return 'Klik / Space untuk lanjut memancing';
    case 'summary': return 'Tekan R untuk hari baru';
    default: return '';
  }
}

function drawHud(ctx, world, pal) {
  // Bilah atas.
  ctx.fillStyle = 'rgba(10,20,36,0.82)';
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = 'rgba(255,213,79,0.8)';
  ctx.fillRect(0, 68, W, 3);

  text(ctx, 'SENJA DI DERMAGA BINTANG', 22, 24, { size: 17, bold: true, color: '#ffd54f' });
  text(ctx, `Tangkapan: ${catchCount(world)}`, 22, 50, { size: 25, bold: true });
  text(ctx, `Keranjang: ${basketValue(world)} koin`, 268, 50, { size: 23, bold: true, color: '#a5d6a7' });
  text(ctx, `Koin: ${world.coins}`, 560, 50, { size: 23, bold: true, color: '#ffe082' });

  // Target harian sebagai bilah kemajuan.
  const value = dayValue(world);
  const frac = clamp(value / DAY_TARGET, 0, 1);
  text(ctx, `Target hari ini ${value}/${DAY_TARGET}`, 742, 24, { size: 16, bold: true, color: '#cfd8dc' });
  roundRect(ctx, 742, 38, 220, 15, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  if (frac > 0) {
    roundRect(ctx, 742, 38, Math.max(15, 220 * frac), 15, 7);
    ctx.fillStyle = frac >= 1 ? '#66bb6a' : '#ffb300';
    ctx.fill();
  }

  text(ctx, `${clockLabel(world.dayT)} • ${pal.label}`, W - 22, 32, {
    size: 27, bold: true, align: 'right', color: '#ffffff',
  });
  // Kemajuan hari.
  roundRect(ctx, W - 222, 52, 200, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  roundRect(ctx, W - 222, 52, Math.max(8, 200 * world.dayT), 8, 4);
  ctx.fillStyle = '#64b5f6';
  ctx.fill();

  // Bilah petunjuk bawah.
  ctx.fillStyle = 'rgba(10,20,36,0.78)';
  ctx.fillRect(0, H - 40, W, 40);
  text(ctx, hintForMode(world), W / 2, H - 20, { size: 19, bold: true, align: 'center', color: '#e3f2fd' });
  text(ctx, 'P jeda • M suara • H bantuan', W - 18, H - 20, { size: 15, align: 'right', color: '#90a4ae' });

  if (world.messageT > 0 && world.message) {
    ctx.save();
    ctx.globalAlpha = clamp(world.messageT, 0, 1);
    const w = Math.max(320, world.message.length * 12.5);
    panel(ctx, W / 2 - w / 2, 84, w, 48, 'rgba(12,22,38,0.85)');
    text(ctx, world.message, W / 2, 109, { size: 22, bold: true, align: 'center', color: '#ffe082' });
    ctx.restore();
  }
}

function drawPowerMeter(ctx, world) {
  const x = W / 2 - 260;
  const y = H - 104;
  const w = 520;
  panel(ctx, x - 18, y - 40, w + 36, 86, 'rgba(12,22,38,0.85)');
  text(ctx, 'TENAGA LEMPARAN', W / 2, y - 18, { size: 18, bold: true, align: 'center', color: '#ffe082' });
  roundRect(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  // Zona terbaik 62-86%.
  ctx.fillStyle = 'rgba(102,187,106,0.55)';
  ctx.fillRect(x + w * 0.62, y, w * 0.24, 26);
  const fillW = (world.power / 100) * w;
  if (fillW > 4) {
    roundRect(ctx, x, y, fillW, 26, 13);
    ctx.fillStyle = world.power > 92 ? '#ef5350' : '#ffb300';
    ctx.fill();
  }
  text(ctx, `${Math.round(world.power)}%`, W / 2, y + 13, { size: 19, bold: true, align: 'center' });
}

function drawTensionMeter(ctx, world) {
  const fight = world.fight;
  if (!fight) return;
  const x = W / 2 - 300;
  const y = 124;
  const w = 600;
  const safeMax = safeTensionMax(world);
  panel(ctx, x - 20, y - 44, w + 40, 118, 'rgba(12,22,38,0.87)');
  text(ctx, `MELAWAN ${world.hooked ? world.hooked.name.toUpperCase() : ''}`, W / 2, y - 20, {
    size: 21, bold: true, align: 'center', color: '#ffe082',
  });
  // Rel tension: hijau aman, kuning hati-hati, merah bahaya.
  roundRect(ctx, x, y, w, 28, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, 28, 14);
  ctx.clip();
  ctx.fillStyle = 'rgba(102,187,106,0.5)';
  ctx.fillRect(x, y, (w * safeMax) / 100, 28);
  ctx.fillStyle = 'rgba(255,179,0,0.55)';
  ctx.fillRect(x + (w * safeMax) / 100, y, (w * (92 - safeMax)) / 100, 28);
  ctx.fillStyle = 'rgba(239,83,80,0.65)';
  ctx.fillRect(x + w * 0.92, y, w * 0.08, 28);
  const fillW = (fight.tension / 100) * w;
  ctx.fillStyle = fight.tension > safeMax ? '#ef5350' : '#ffd54f';
  ctx.fillRect(x, y, fillW, 28);
  // Garis batas zona aman tetap terlihat di atas isian.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + (w * safeMax) / 100 - 2, y, 4, 28);
  ctx.restore();
  text(ctx, `TENSION ${Math.round(fight.tension)}`, W / 2, y + 14, { size: 19, bold: true, align: 'center' });

  // Jarak ikan ke dermaga + strain senar.
  const caughtFrac = 1 - fight.distance / 100;
  roundRect(ctx, x, y + 40, w, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
  if (caughtFrac > 0.01) {
    roundRect(ctx, x, y + 40, Math.max(16, w * caughtFrac), 16, 8);
    ctx.fillStyle = '#4fc3f7';
    ctx.fill();
  }
  text(ctx, `Jarak ke dermaga ${Math.round(fight.distance)} m`, x + 12, y + 48, { size: 15, bold: true });
  if (fight.strain > 0.03) {
    text(ctx, `SENAR MENEGANG ${Math.round(fight.strain * 100)}%!`, x + w, y + 48, {
      size: 16, bold: true, align: 'right', color: '#ef9a9a',
    });
  }
}

function drawMiniLog(ctx, world) {
  const x = 876;
  const y = 88;
  const w = 382;
  const rows = world.log.slice(-5).reverse();
  const h = 92 + rows.length * 40;
  panel(ctx, x, y, w, h, 'rgba(12,22,38,0.88)');
  text(ctx, 'LOG TANGKAPAN HARI INI', x + 20, y + 30, { size: 19, bold: true, color: '#ffd54f' });
  text(ctx, `${catchCount(world)} ikan • nilai ${dayValue(world)} koin`, x + 20, y + 58, {
    size: 18, bold: true, color: '#a5d6a7',
  });
  rows.forEach((entry, i) => {
    const ry = y + 96 + i * 40;
    text(ctx, entry.name, x + 20, ry, { size: 18, bold: true, color: entry.rarityColor });
    text(ctx, `${entry.kg.toFixed(2)} kg`, x + 224, ry, { size: 17, color: '#cfd8dc' });
    text(ctx, `${entry.value} koin`, x + w - 18, ry, { size: 18, bold: true, align: 'right', color: '#ffe082' });
  });
}

function drawCaughtCard(ctx, world) {
  const entry = world.lastCatch;
  if (!entry) return;
  const species = world.hooked;
  const x = W / 2 - 300;
  const y = 150;
  panel(ctx, x, y, 600, 330, 'rgba(12,22,38,0.92)');
  text(ctx, 'DAPAT IKAN!', W / 2, y + 42, { size: 34, bold: true, align: 'center', color: '#ffd54f' });
  if (species) {
    drawFishShape(ctx, W / 2, y + 128, species, species.scale * 1.25, 1, world.animT * 6);
  }
  text(ctx, entry.name, W / 2, y + 196, { size: 32, bold: true, align: 'center', color: entry.rarityColor });
  text(ctx, `${entry.rarity} • ${entry.kg.toFixed(2)} kg • ${entry.value} koin`, W / 2, y + 234, {
    size: 23, bold: true, align: 'center',
  });
  if (species) {
    text(ctx, species.blurb, W / 2, y + 268, { size: 17, align: 'center', color: '#b0bec5' });
  }
  text(ctx, `Total tangkapan hari ini: ${catchCount(world)} ikan (${dayValue(world)} koin)`, W / 2, y + 300, {
    size: 19, bold: true, align: 'center', color: '#a5d6a7',
  });
}

function drawLogOverlay(ctx, world) {
  const x = W / 2 - 410;
  const y = 92;
  const w = 820;
  const h = 520;
  panel(ctx, x, y, w, h, 'rgba(10,20,36,0.94)');
  text(ctx, 'LOG TANGKAPAN HARI INI', W / 2, y + 42, { size: 32, bold: true, align: 'center', color: '#ffd54f' });
  const best = bestCatch(world);
  text(ctx, `${catchCount(world)} ikan tertangkap • nilai hari ini ${dayValue(world)} koin • target ${DAY_TARGET}`, W / 2, y + 80, {
    size: 21, bold: true, align: 'center', color: '#a5d6a7',
  });
  if (best) {
    text(ctx, `Terbaik: ${best.name} ${best.kg.toFixed(2)} kg (${best.value} koin)`, W / 2, y + 110, {
      size: 19, align: 'center', color: best.rarityColor,
    });
  }
  const rows = world.log.slice(-9).reverse();
  if (rows.length === 0) {
    text(ctx, 'Belum ada tangkapan. Lempar umpanmu ke danau!', W / 2, y + 220, {
      size: 22, align: 'center', color: '#b0bec5',
    });
  }
  rows.forEach((entry, i) => {
    const ry = y + 152 + i * 40;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, x + 34, ry - 18, w - 68, 37, 9);
      ctx.fill();
    }
    text(ctx, `${world.log.length - i}.`, x + 52, ry, { size: 19, color: '#90a4ae' });
    text(ctx, entry.name, x + 96, ry, { size: 21, bold: true, color: entry.rarityColor });
    text(ctx, entry.rarity, x + 396, ry, { size: 18, color: '#cfd8dc' });
    text(ctx, `${entry.kg.toFixed(2)} kg`, x + 540, ry, { size: 19, color: '#ffffff' });
    text(ctx, entry.clock, x + 628, ry, { size: 18, color: '#90a4ae' });
    text(ctx, `${entry.value} koin`, x + w - 48, ry, { size: 20, bold: true, align: 'right', color: '#ffe082' });
  });
  text(ctx, `Di keranjang (belum dijual): ${basketValue(world)} koin • Sudah terjual: ${world.soldValue} koin • Koin di tangan: ${world.coins}`, W / 2, y + h - 34, {
    size: 19, bold: true, align: 'center', color: '#e3f2fd',
  });
}

function drawShopOverlay(ctx, world) {
  const x = W / 2 - 430;
  const y = 92;
  const w = 860;
  const h = 520;
  panel(ctx, x, y, w, h, 'rgba(10,20,36,0.94)');
  text(ctx, 'TOKO DERMAGA', W / 2, y + 42, { size: 34, bold: true, align: 'center', color: '#ffd54f' });
  text(ctx, `Koinmu: ${world.coins} • Keranjang ikan: ${basketValue(world)} koin (${world.basket.length} ikan)`, W / 2, y + 82, {
    size: 22, bold: true, align: 'center', color: '#a5d6a7',
  });
  roundRect(ctx, x + 60, y + 106, w - 120, 52, 12);
  ctx.fillStyle = basketValue(world) > 0 ? 'rgba(102,187,106,0.35)' : 'rgba(255,255,255,0.08)';
  ctx.fill();
  text(ctx, basketValue(world) > 0
    ? `Tekan S — Jual semua ikan di keranjang seharga ${basketValue(world)} koin`
    : 'Keranjang kosong — tangkap ikan dulu, lalu jual di sini (S)', W / 2, y + 132, {
    size: 21, bold: true, align: 'center',
  });

  UPGRADES.forEach((def, i) => {
    const level = world.upgrades[def.id];
    const price = upgradePrice(world, def.id);
    const ry = y + 196 + i * 96;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 48, ry - 38, w - 96, 84, 14);
    ctx.fill();
    text(ctx, `[${def.key}] ${def.levels[level]}`, x + 76, ry - 12, { size: 24, bold: true, color: '#ffffff' });
    // Titik level.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#ffd54f' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x + 82 + p * 26, ry + 20, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, level >= 3 ? def.describe(level) : `Berikutnya: ${def.levels[level + 1]} — ${def.describe(level + 1)}`, x + 176, ry + 20, {
      size: 18, color: '#b0bec5',
    });
    if (price === null) {
      text(ctx, 'MAKS', x + w - 76, ry, { size: 24, bold: true, align: 'right', color: '#66bb6a' });
    } else {
      text(ctx, `${price} koin`, x + w - 76, ry, {
        size: 25, bold: true, align: 'right',
        color: world.coins >= price ? '#ffe082' : '#ef9a9a',
      });
    }
  });
  text(ctx, `Nilai tangkapan hari ini: ${dayValue(world)} / target ${DAY_TARGET} koin`, W / 2, y + h - 32, {
    size: 20, bold: true, align: 'center', color: '#e3f2fd',
  });
}

function drawHelpOverlay(ctx, world) {
  const x = W / 2 - 400;
  const y = 110;
  panel(ctx, x, y, 800, 470, 'rgba(10,20,36,0.94)');
  text(ctx, 'CARA MAIN', W / 2, y + 44, { size: 32, bold: true, align: 'center', color: '#ffd54f' });
  const lines = [
    '1. Gerakkan mouse (atau A/D) untuk memilih titik lemparan.',
    '   Air dalam di kanan menyimpan ikan yang lebih besar.',
    '2. TAHAN klik / Space untuk mengisi tenaga, lepaskan untuk melempar.',
    '3. Tunggu pelampung bergoyang. Saat tanda ! muncul, klik cepat',
    '   untuk menyentak kail sebelum ikan pergi.',
    '4. Fight: TAHAN untuk menggulung, LEPASKAN saat tension merah',
    '   supaya senar tidak putus. Ikan langka melawan lebih keras!',
    '5. Jual ikan di Toko Dermaga (B, lalu S) dan beli upgrade joran,',
    '   reel, dan umpan. Capai target nilai sebelum malam berakhir.',
    '',
    'Spesies berubah mengikuti fase hari: Belida Senja muncul sore,',
    'Patin Bulan dan Naga Danau Mini berkeliaran malam hari.',
    'L log • B toko • P jeda • M suara • R hari baru',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, x + 56, y + 96 + i * 27, { size: 20, color: '#e3f2fd' });
  });
}

function drawSummary(ctx, world) {
  const s = world.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(6,10,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 340;
  const y = 118;
  panel(ctx, x, y, 680, 440, 'rgba(10,20,36,0.95)');
  text(ctx, 'HARI BERAKHIR', W / 2, y + 50, { size: 38, bold: true, align: 'center', color: '#ffd54f' });
  // Bintang penilaian.
  for (let i = 0; i < 3; i++) {
    const cx = W / 2 - 84 + i * 84;
    const cy = y + 118;
    ctx.fillStyle = i < s.stars ? '#ffd54f' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? 34 : 15;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  text(ctx, `Nilai tangkapan: ${s.value} koin (target ${s.target})`, W / 2, y + 188, {
    size: 26, bold: true, align: 'center', color: s.value >= s.target ? '#a5d6a7' : '#ffffff',
  });
  text(ctx, `Ikan tertangkap: ${s.count} • Lepas: ${s.escaped} • Senar putus: ${s.snapped}`, W / 2, y + 232, {
    size: 21, align: 'center',
  });
  if (s.best) {
    text(ctx, `Tangkapan terbaik: ${s.best.name}`, W / 2, y + 276, {
      size: 23, bold: true, align: 'center', color: s.best.rarityColor,
    });
    text(ctx, `${s.best.rarity} • ${s.best.kg.toFixed(2)} kg • ${s.best.value} koin`, W / 2, y + 308, {
      size: 20, align: 'center', color: '#cfd8dc',
    });
  }
  text(ctx, s.stars >= 2 ? 'Dermaga bangga padamu, Nelayan Bintang!' : 'Besok danau memberi kesempatan lagi.', W / 2, y + 356, {
    size: 21, align: 'center', color: '#ffe082',
  });
  text(ctx, 'Tekan R untuk memulai hari baru', W / 2, y + 400, {
    size: 22, bold: true, align: 'center',
  });
}

export function drawScene(ctx, world) {
  const pal = blendedPalette(world);
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);

  // Ikan ambient terlihat berenang di bawah permukaan.
  for (const fish of world.ambientFish) {
    drawFishShape(ctx, fish.x, fish.y, fish.species, fish.species.scale * 0.82, fish.dir, fish.wiggle, 0.62);
  }

  const tip = drawDockAndAngler(ctx, world, pal);

  // Ikan yang sedang dilawan, di ujung senar.
  if (world.mode === 'fight' && world.fight && world.hooked) {
    const f = world.fight;
    const angle = f.jumpHeight > 4 ? -0.5 : Math.sin(world.animT * 6) * 0.16;
    drawFishShape(ctx, f.fishX, f.fishY, world.hooked, world.hooked.scale * 1.32, -1, world.animT * 13, 1, angle);
  }
  if (world.mode === 'caught' && world.hooked) {
    drawFishShape(ctx, 470, WATER_Y - 118, world.hooked, world.hooked.scale * 1.05, 1, world.animT * 10, 1, -0.25);
  }

  drawLineAndLure(ctx, world, tip);
  drawParticles(ctx, world);
  drawHud(ctx, world, pal);

  if (world.mode === 'charging') drawPowerMeter(ctx, world);
  // Di scene cover panel log ringkas mengambil sisi kanan; meter
  // tension disembunyikan agar keduanya tidak saling menutupi.
  if (world.mode === 'fight' && !world.showMiniLog) drawTensionMeter(ctx, world);
  if (world.showMiniLog && !world.overlay) drawMiniLog(ctx, world);
  if (world.mode === 'caught' && !world.overlay) drawCaughtCard(ctx, world);
  if (world.mode === 'summary') drawSummary(ctx, world);
  if (world.overlay === 'log') drawLogOverlay(ctx, world);
  if (world.overlay === 'shop') drawShopOverlay(ctx, world);
  if (world.overlay === 'help') drawHelpOverlay(ctx, world);

  if (world.paused) {
    ctx.fillStyle = 'rgba(6,10,24,0.5)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'JEDA', W / 2, H / 2 - 16, { size: 54, bold: true, align: 'center', color: '#ffd54f' });
    text(ctx, 'Tekan P untuk lanjut', W / 2, H / 2 + 34, { size: 24, bold: true, align: 'center' });
  }
}
