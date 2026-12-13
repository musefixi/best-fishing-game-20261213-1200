// Senja di Dermaga Bintang — data permainan.
// Semua nama spesies, umpan, dan harga di berkas ini karangan sendiri.

export const VIEW = { width: 1280, height: 720, waterY: 438 };
export const DAY_SECONDS = 180; // satu hari mancing = 3 menit
export const DAY_TARGET = 350; // target nilai tangkapan harian (koin)

// Empat fase hari. `at` adalah posisi fase pada garis waktu hari (0..1).
// Warna langit/air diinterpolasi antar fase oleh render.js.
export const PHASES = [
  {
    id: 'pagi', label: 'Pagi', at: 0.0,
    skyTop: '#7ec8e3', skyMid: '#cdeffd', skyLow: '#fff3c9',
    sun: '#fff2a8', sunY: 150, waterTop: '#3d9db8', waterDeep: '#14586e',
    hill: '#5d8f6e', glow: 0.25,
  },
  {
    id: 'siang', label: 'Siang', at: 0.34,
    skyTop: '#3f9be0', skyMid: '#8fd4f7', skyLow: '#e8fbff',
    sun: '#fffbe0', sunY: 84, waterTop: '#2fa3c4', waterDeep: '#0f5a78',
    hill: '#4c8262', glow: 0.1,
  },
  {
    id: 'sore', label: 'Sore', at: 0.67,
    skyTop: '#5a4a9e', skyMid: '#e2703a', skyLow: '#ffd98a',
    sun: '#ffb347', sunY: 326, waterTop: '#7a5a8e', waterDeep: '#2c2a5e',
    hill: '#4a3f63', glow: 0.85,
  },
  {
    id: 'malam', label: 'Malam', at: 0.92,
    skyTop: '#0b1030', skyMid: '#1d2a5e', skyLow: '#3a4a7a',
    sun: '#f4f1de', sunY: 110, waterTop: '#1d3a63', waterDeep: '#081426',
    hill: '#141c38', glow: 0.55,
  },
];

// Spesies ikan danau. phaseWeights: peluang relatif per fase hari.
// strength: seberapa keras ikan melawan saat fight (0..1).
// surge: pola tarikan — 'steady' | 'burst' | 'sneaky' | 'royal'.
export const SPECIES = [
  {
    id: 'puyu-kaca', name: 'Puyu Kaca', rarity: 'Biasa', rarityColor: '#cfd8dc',
    minKg: 0.1, maxKg: 0.5, pricePerKg: 18, strength: 0.12, surge: 'steady',
    body: '#b8d8e8', belly: '#eef7fb', fin: '#7fb3cc', stripe: '#8fc3dd',
    scale: 0.55, depth: 0.35, phaseWeights: { pagi: 10, siang: 8, sore: 7, malam: 3 },
    blurb: 'Badannya tembus cahaya; bayangannya lebih dulu terlihat daripada ikannya.',
  },
  {
    id: 'sirip-perak', name: 'Sirip Perak', rarity: 'Biasa', rarityColor: '#cfd8dc',
    minKg: 0.2, maxKg: 0.9, pricePerKg: 22, strength: 0.2, surge: 'steady',
    body: '#c9d4dc', belly: '#ffffff', fin: '#90a4ae', stripe: '#78909c',
    scale: 0.7, depth: 0.45, phaseWeights: { pagi: 9, siang: 10, sore: 8, malam: 4 },
    blurb: 'Siripnya berkilau seperti koin yang jatuh ke danau.',
  },
  {
    id: 'belanak-awan', name: 'Belanak Awan', rarity: 'Biasa', rarityColor: '#cfd8dc',
    minKg: 0.3, maxKg: 1.2, pricePerKg: 26, strength: 0.28, surge: 'burst',
    body: '#a8c8ec', belly: '#f2f8ff', fin: '#5b8fd6', stripe: '#7fb0e8',
    scale: 0.8, depth: 0.3, phaseWeights: { pagi: 6, siang: 11, sore: 6, malam: 2 },
    blurb: 'Suka melompat mengejar capung di atas permukaan air.',
  },
  {
    id: 'gabus-batu', name: 'Gabus Batu', rarity: 'Tidak Biasa', rarityColor: '#81c784',
    minKg: 0.8, maxKg: 2.6, pricePerKg: 34, strength: 0.45, surge: 'burst',
    body: '#6d7c5f', belly: '#c9cfae', fin: '#46543c', stripe: '#39482f',
    scale: 1.0, depth: 0.75, phaseWeights: { pagi: 5, siang: 5, sore: 7, malam: 6 },
    blurb: 'Diam seperti batu berlumut, lalu menyambar tanpa peringatan.',
  },
  {
    id: 'patin-bulan', name: 'Patin Bulan', rarity: 'Tidak Biasa', rarityColor: '#81c784',
    minKg: 1.0, maxKg: 3.4, pricePerKg: 40, strength: 0.5, surge: 'steady',
    body: '#8e9bb5', belly: '#e8ecf5', fin: '#5d6b8a', stripe: '#74839f',
    scale: 1.1, depth: 0.85, phaseWeights: { pagi: 2, siang: 2, sore: 6, malam: 11 },
    blurb: 'Kumis panjangnya membaca arus seperti membaca peta.',
  },
  {
    id: 'belida-senja', name: 'Belida Senja', rarity: 'Langka', rarityColor: '#64b5f6',
    minKg: 1.2, maxKg: 3.0, pricePerKg: 62, strength: 0.58, surge: 'sneaky',
    body: '#c97b4a', belly: '#ffd9a8', fin: '#8e4f26', stripe: '#a8622f',
    scale: 1.05, depth: 0.55, phaseWeights: { pagi: 2, siang: 3, sore: 11, malam: 4 },
    blurb: 'Hanya muncul saat langit berubah oranye; warnanya meniru senja.',
  },
  {
    id: 'toman-kristal', name: 'Toman Kristal', rarity: 'Langka', rarityColor: '#64b5f6',
    minKg: 1.8, maxKg: 4.6, pricePerKg: 74, strength: 0.68, surge: 'burst',
    body: '#4a7a8c', belly: '#cfe8ee', fin: '#2c4f5e', stripe: '#bfeef7',
    scale: 1.25, depth: 0.65, phaseWeights: { pagi: 3, siang: 4, sore: 7, malam: 5 },
    blurb: 'Sisiknya memantulkan cahaya seperti pecahan kaca berwarna.',
  },
  {
    id: 'koi-langit', name: 'Koi Langit Terbalik', rarity: 'Epik', rarityColor: '#ba68c8',
    minKg: 1.5, maxKg: 3.8, pricePerKg: 120, strength: 0.72, surge: 'sneaky',
    body: '#f2f0e6', belly: '#ffffff', fin: '#e2703a', stripe: '#d94f30',
    scale: 1.15, depth: 0.4, phaseWeights: { pagi: 4, siang: 7, sore: 5, malam: 2 },
    blurb: 'Bercak di punggungnya membentuk rasi bintang kecil.',
  },
  {
    id: 'naga-mini', name: 'Naga Danau Mini', rarity: 'Epik', rarityColor: '#ba68c8',
    minKg: 2.2, maxKg: 5.5, pricePerKg: 150, strength: 0.82, surge: 'royal',
    body: '#2e7d6b', belly: '#bfe8d8', fin: '#ffb347', stripe: '#1d5c4e',
    scale: 1.4, depth: 0.8, phaseWeights: { pagi: 1, siang: 1, sore: 4, malam: 8 },
    blurb: 'Bersisik hijau zamrud dengan sirip seperti sayap kecil.',
  },
  {
    id: 'raja-senja', name: 'Raja Senja Bermahkota', rarity: 'Legendaris', rarityColor: '#ffb300',
    minKg: 3.5, maxKg: 8.0, pricePerKg: 240, strength: 0.95, surge: 'royal',
    body: '#8e44ad', belly: '#f3d9ff', fin: '#ffb300', stripe: '#ffd54f',
    scale: 1.65, depth: 0.6, phaseWeights: { pagi: 0, siang: 0, sore: 3, malam: 3 },
    blurb: 'Mahkota sirip emasnya hanya terlihat oleh nelayan yang sabar.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Umpan adalah tingkatan permanen: makin tinggi, makin besar peluang
// spesies langka mendekat dan makin cepat ikan menggigit.
export const BAITS = [
  { level: 0, name: 'Cacing Tanah', price: 0, rareBonus: 0, biteSpeed: 1.0 },
  { level: 1, name: 'Udang Kecil Segar', price: 60, rareBonus: 0.6, biteSpeed: 1.15 },
  { level: 2, name: 'Pelet Bintang', price: 140, rareBonus: 1.4, biteSpeed: 1.3 },
  { level: 3, name: 'Umpan Cahaya Bulan', price: 300, rareBonus: 2.6, biteSpeed: 1.5 },
];

// Upgrade yang dijual di toko dermaga. Efeknya nyata di mekanik:
// joran memperlebar zona aman tension + lemparan lebih jauh,
// reel mempercepat gulungan, umpan menaikkan peluang langka.
export const UPGRADES = [
  {
    id: 'rod', name: 'Joran Bambu Lentur', key: '1',
    levels: ['Joran Kayu Biasa', 'Joran Bambu Lentur', 'Joran Serat Danau', 'Joran Naga Lentur'],
    prices: [70, 160, 340],
    describe: (lvl) => `Zona aman tension +${lvl * 6}, lemparan +${lvl * 8}%`,
  },
  {
    id: 'reel', name: 'Reel Gulung Cepat', key: '2',
    levels: ['Reel Engkol Tangan', 'Reel Gulung Cepat', 'Reel Roda Gigi Halus', 'Reel Pusaran Air'],
    prices: [60, 150, 320],
    describe: (lvl) => `Kecepatan gulung +${lvl * 22}%`,
  },
  {
    id: 'bait', name: 'Umpan Lebih Wangi', key: '3',
    levels: BAITS.map((b) => b.name),
    prices: BAITS.slice(1).map((b) => b.price),
    describe: (lvl) => `Peluang langka +${Math.round(BAITS[lvl].rareBonus * 40)}%, gigitan lebih cepat`,
  },
];

export const RARITY_ORDER = ['Biasa', 'Tidak Biasa', 'Langka', 'Epik', 'Legendaris'];
