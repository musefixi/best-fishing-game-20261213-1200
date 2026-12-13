[![make.fun live](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/musefixi/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/musefixi/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

# Senja di Dermaga Bintang

Game memancing di danau pegunungan, dari pagi sampai malam dalam satu hari
tiga menit. Kamu nelayan di dermaga kayu berlentera: lempar umpan sejauh
yang kamu berani, sentak kail tepat saat tanda seru muncul, lalu lawan ikan
dalam minigame tension — gulung saat aman, lepaskan saat senar memerah,
atau senarmu putus.

Sepuluh spesies karangan sendiri berenang di danau ini, dari Puyu Kaca yang
tembus cahaya sampai Raja Senja Bermahkota yang hanya muncul saat langit
berubah oranye dan ungu. Spesies berubah mengikuti fase hari (pagi, siang,
sore, malam), kedalaman air, dan umpan yang kamu pakai. Jual tangkapan di
Toko Dermaga, beli joran yang lebih lentur, reel yang lebih cepat, dan
umpan yang lebih wangi, lalu kejar target nilai harian sebelum malam
berakhir dan bintang penilaian dibagikan.

Semua art digambar prosedural di canvas 2D dan semua suara disintesis
dengan WebAudio. Tidak ada aset eksternal dan tidak ada permintaan jaringan:
game ini statis murni di bawah `game/`.

## Cara main

- **Mouse / A-D** — memilih titik lemparan (air dalam di kanan = ikan besar)
- **Tahan klik / Space, lalu lepaskan** — mengisi tenaga dan melempar umpan
- **Klik / Space saat tanda `!` muncul** — menyentak kail
- **Tahan klik / Space saat fight** — menggulung; lepaskan saat tension
  masuk zona merah supaya senar tidak putus
- **L** — log tangkapan hari ini
- **B** — Toko Dermaga (di dalam toko: **S** jual semua ikan,
  **1/2/3** beli upgrade joran/reel/umpan)
- **P** jeda • **M** suara • **H** bantuan • **R** hari baru

Parameter URL opsional: `?seed=12345` untuk hari yang bisa diulang persis,
dan `?shot=cover|fight|log|shop` untuk scene screenshot deterministik.

## Cara menjalankan

Butuh Node 22+ hanya untuk server lokal dan penyerahan; gamenya sendiri
HTML/JS statis.

```bash
node serve.ts
# buka http://localhost:8080/
```

Atau sajikan folder `game/` dengan server statis apa pun.

Penyerahan make.fun (menyalin `game/` + `screenshots/` dan menulis
`dossier.json`):

```bash
MAKEFUN_OUTPUT_DIR=/tmp/fish-out node main.ts
```

## Struktur

- `game/index.html` — halaman permainan
- `game/src/config.js` — spesies, umpan, upgrade, fase hari
- `game/src/random.js` — RNG ber-seed
- `game/src/world.js` — state, log tangkapan, toko, ringkasan hari
- `game/src/fish.js` — ikan ambient, gigitan, fight tension
- `game/src/render.js` — seluruh gambar canvas dan HUD
- `game/src/audio.js` — suara synth WebAudio
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — scene screenshot deterministik
- `game/src/main.js` — state machine dan game loop
- `screenshots/` — render asli dari kode game di browser headless
- `main.ts` — penyerahan entry (dossier make.fun)

## Lisensi

MIT — lihat `LICENSE`.
