# Anak Karaeng — game 2D budaya Sulawesi Selatan

## Cara jalanin (VS Code)
- Klik kanan `index.html` → **Open with Live Server**, atau
- double-click `index.html` (jalan juga tanpa server), atau `npx vite` di folder ini.

## Struktur
- `index.html` / `style.css` : kerangka dan tampilan UI (bubble chat, HUD, battle)
- `js/config.js` : judul, warna tile, tampilan karakter, dialog NPC, cerita, kuis, stat battle, musuh
- `js/art.js`    : semua pixel art dibuat lewat kode
- `js/world.js`  : layout pulau (buildIsland), museum, rumah adat, collision
- `js/battle.js` : sistem fight ala Pokemon
- `js/main.js`   : loop game, interaksi, alur cerita (portal, boss, artefak, ritual)
- `sprites.html` : galeri sprite, download PNG buat diedit

## Ganti desain
1. Buka `sprites.html`, download sprite yang mau diganti.
2. Edit (ukuran harus sama), simpan ke `assets/<key>.png`.
3. Tulis key-nya di `CONFIG.customAssets` (js/config.js).
Warna tile dan baju karakter bisa diubah langsung di `CONFIG.colors` dan `CONFIG.characters`.

## Ganti alur
`STORY`, `NPCS`, `OBJECTIVES`, `ENEMIES`, `QUIZ` di `js/config.js`.
Kontrol: WASD/panah, Shift lari, E/Spasi/Enter interaksi, M musik.

## Layar judul
Memakai video `assets/menu-bg.mp4` (judul & tombol sudah ada di video, area klik transparan ada di index.html).
Ganti video = timpa file itu; kalau posisi tombolnya beda, ubah left/top di tombol `.hot` pada index.html.
Suasana dark fantasy in-game: `CONFIG.mood` dan `CONFIG.moodIndoor` (js/config.js).

## Jalanin lewat npm
    npm install      # cukup sekali
    npm run dev      # buka alamat http://localhost:5173 di Chrome/Edge

## Musik (BGM)
BGM dibuat lewat kode (`js/ui.js`, objek `SONGS`): title, island, museum, battle, boss, ending — nuansa kecapi, gong, dan ganrang dengan tangga nada pelog/pentatonik.
Mau pakai file sendiri? Isi `CONFIG.music` di js/config.js, mis. `battle: 'assets/battle.mp3'` (file menggantikan musik kode untuk lagu itu). Tombol M / Settings untuk mute.

## Battle: tombol Kembali
Di menu Skill, Tas, dan Kabur ada tombol **◀ KEMBALI** (atau Esc / Backspace / X). Kabur sekarang meminta konfirmasi dulu.
