# best-space-exploration-game-20261204-1200-ka-fresh

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/hiduplahzomb/best-space-exploration-game-20261204-1200-ka-fresh/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/hiduplahzomb/best-space-exploration-game-20261204-1200-ka-fresh/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

CAKRAWALA DRIFT: Slingshot Survey — 14 Sistem, 61 Planet, 48 Situs. Kamu pilot kapal survei **KSV Cakrawala**. Petakan **Lumen Reach** — 14 sistem bintang bernama, 61 planet, 48 situs penemuan, 6 mineral — dan selesaikan 6 misi kontrak survei, lalu pulang dengan cargo penuh ke Port Cakrawala.

## Run it

```sh
# Buka game/index.html di desktop Chrome — tanpa build, tanpa network.
# Atau jalankan server statis dari folder ini dan buka http://localhost:8080
python3 -m http.server 8080
```

---

## Hook: Slingshot Gravitasi

Terbang dekat planet dan gravitasinya melemparmu maju — gratis. Makin dekat lintasanmu, makin besar bonusnya, dan layar menuliskannya besar-besar:

> **SLINGSHOT 42 KM — +38 KM/S, FUEL SAVED 12%**

Setiap assist tercatat (jarak terdekat, bonus kecepatan, total bahan bakar yang dihemat) dan jadi bagian dari skor kontrakmu. Terbang boros itu pilihan — atau rencanakan rute yang melengkung dari planet ke planet dan hemat bahan bakar.

## Yang ada di dalam game

- **Peta bintang hidup**: 14 sistem bernama (Vela Prime, Kestrel Reach, Senja Hollow, Mahakam Expanse, …), 61 planet dengan cincin, sabuk asteroid, dua stasiun, dan anomali yang melayang (Solar Flare, Ion Storm, Sinyal Misterius).
- **Penambangan**: 6 mineral bernama sendiri — Aurium, Velacite, Thalorite, Zenthium, Lumite, Ferronova — ditambang dengan beam (tahan E), dijual otomatis saat docking.
- **Log penemuan**: setiap sistem, planet, dan situs baru tercatat dengan waktu dan bayaran kreditnya. Situs langka: bangkai legendaris **SS Layar Patah**, kapal surveyor yang hilang 40 tahun.
- **Manajemen nyata**: bahan bakar terkuras tiap dorongan, hull rusak oleh asteroid dan solar flare, cargo terbatas 120 unit. Isi ulang + reparasi hanya di stasiun.
- **6 misi kontrak**: survei 6 sistem, temukan 10 situs, tambang 40 unit, slingshot 5 kali, temukan SS Layar Patah, lalu docking kembali — kontrak selesai, layar ringkasan menampilkan seluruh perjalananmu.

## Kontrol

| Input | Aksi |
| --- | --- |
| WASD / panah | Dorong ke segala arah (dengan drift) |
| Klik + tahan mouse | Terbang menuju titik klik |
| E (tahan) | Tambang planet/situs terdekat |
| R (tahan di stasiun) | Docking: isi bahan bakar, reparasi, jual cargo |
| Spasi | Rem |
| P / Esc | Jeda |
| Enter / klik | Mulai / main lagi |

## Screenshot

Keempat screenshot di `screenshots/` adalah render asli dari kode game ini (`?shot=launch|slingshot|discovery|docking&seed=1`): peluncuran dari Port Cakrawala, slingshot di raksasa gas, penemuan SS Layar Patah, dan docking kembali dengan kontrak selesai.

## Dossier

Lihat [DOSSIER.md](DOSSIER.md) untuk arsitektur, sistem, dan struktur file.

## Lisensi

MIT — lihat [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=2wgaefze&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
