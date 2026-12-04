# DOSSIER — Cakrawala Drift: Slingshot Survey

## Game

Kapal survei KSV Cakrawala menjelajahi Lumen Reach: 14 sistem bintang bernama,
61 planet, 48 situs, 6 mineral, 6 misi kontrak. Mekanik utama adalah **slingshot
gravitasi** — terbang di dalam sabuk gravitasi planet memberi dorongan kecepatan
dan menghemat bahan bakar, dengan jarak terdekat, bonus km/s, dan persen hemat
yang tercetak besar di HUD. Di sekelilingnya: penambangan beam, log penemuan
berbayar kredit, manajemen bahan bakar + hull, anomali acak, dan docking di
stasiun untuk isi ulang, reparasi, dan jual cargo. Kontrak selesai saat seluruh
misi tuntas dan kapal docking kembali di Port Cakrawala.

## Kontrol

- WASD / panah: dorong (drift, ada inersia)
- Klik + tahan mouse: terbang menuju titik klik
- E (tahan): tambang planet/situs terdekat
- R (tahan di stasiun): docking — isi bahan bakar, reparasi hull, jual cargo
- Spasi: rem · P / Esc: jeda · Enter / klik: mulai / main lagi

## Sistem

- **Fisika** (`world.js`): dorongan + drag ringan + gravitasi tiap planet
  (tarikan kuadrat terbalik). Di dalam sabuk slingshot (1,35–3,2× radius
  planet) kecepatan yang didapat dicatat sebagai assist: jarak terdekat (km),
  bonus km/s, dan % bahan bakar yang dihemat.
- **Penemuan** (`world.js` + `galaxy.js`): sistem/planet/situs pertama kali
  didekati memberi kredit (sistem 120, planet 40, situs 90, derelict 500,
  anomali 160) dan masuk log berstempel waktu.
- **Penambangan**: beam 1,6 detik per siklus, 6 unit per siklus, cargo maks
  120; harga jual per mineral 7–18 cr.
- **Anomali**: Solar Flare (hull terkikis dekat bintang), Ion Storm
  (dorongan +20%), Sinyal Misterius (ping ke situs langka) — muncul berkala.
- **Misi**: 6 objektif kontrak dengan progres hidup di HUD; kontrak selesai
  hanya lewat docking di Port Cakrawala setelah 5 misi lain tuntas.
- **Galaksi** (`galaxy.js`): deterministik per seed — 14 sistem di koordinat
  tetap, planet mengorbit bintangnya, 48 situs (derelict/ruin/beacon/anomali/
  mine), 3 sabuk asteroid, 2 stasiun, SS Layar Patah di Senja Hollow.

## Struktur file

| File | Tugas |
| --- | --- |
| `game/index.html` | Halaman: canvas fullscreen + status aksesibilitas |
| `game/src/main.js` | Boot + loop 60 Hz + layar (title/play/pause/akhir) + mode `?shot=` |
| `game/src/config.js` | Semua angka tuning, nama, warna, dan 14 sistem |
| `game/src/random.js` | RNG seed (mulberry32) |
| `game/src/galaxy.js` | Membangun Reach: sistem, planet, situs, sabuk, stasiun, anomali |
| `game/src/world.js` | Aturan main: fisika, slingshot, tambang, penemuan, misi, log |
| `game/src/render.js` | Semua gambar: nebula, planet bercincin, kapal, HUD 8 zona |
| `game/src/input.js` | Keyboard + mouse |
| `game/src/shots.js` | 4 scene screenshot dari state game asli |
| `main.ts` | Program hand-in: salin game/ + screenshots/ → /output, tulis dossier.json |
| `vendor/makefun-game.ts` | Pustaka make.fun dari kit, tanpa diubah |

## Screenshot

`?shot=launch|slingshot|discovery|docking&seed=1` mementaskan 4 adegan lewat
aturan game yang sama (bukan gambar tempelan): peluncuran, slingshot di raksasa
gas, penemuan SS Layar Patah, dan ringkasan kontrak selesai. `window.__shotReady`
ditandai setelah dua frame terpoles.

## Teknologi

Canvas 2D murni, ES module, tanpa library, tanpa network, tanpa build step.
Jalan dari file statis di desktop Chrome.
