/* =====================================================================
   CONFIG.JS  —  semua yang gampang kamu ubah ada di file ini:
   judul, warna tile, tampilan karakter, dialog NPC, soal kuis,
   stat battle, nama pusaka, teks objektif, dll.
   ===================================================================== */

// Jenis tile (jangan diubah urutannya kalau tidak paham)
const K = { DEEP:0, WATER:1, SAND:2, GRASS:3, PATH:4, ROCK:5, STONE:6, WOOD:7, MARBLE:8, FORTWALL:9, INTWALL:10, CARPET:11, DOCK:12 };

const CONFIG = {
  title: 'JEJAK KARAENG',
  subtitle: 'South Sulawesi Dark Fantasy',
  playerName: 'Daeng',

  tile: 32,                       // ukuran 1 tile (px). Makin besar = makin detail
  view: { w: 960, h: 540 },       // resolusi internal layar (makin kecil = pixel makin besar)
  speed: 108,                     // kecepatan jalan (px/detik)
  run: 1.65,                      // pengali kalau tahan Shift

  // ---- GANTI ART ------------------------------------------------------
  // 1) Buka sprites.html, download PNG sprite yang mau kamu ganti.
  // 2) Edit di Aseprite / Photoshop / dll (ukuran harus sama, atau kelipatannya TIDAK didukung).
  // 3) Simpan ke folder assets/ dengan nama  <key>.png   (contoh: assets/char.player.png)
  // 4) Tulis key-nya di array di bawah. Selesai! Sprite buatan kode otomatis diganti.
  customAssets: [
    // 'char.player', 'obj.house', 'tile.grass0', 'item.badik'
  ],

  // ---- MUSIK (opsional) ----------------------------------------------
  // isi path file mp3/ogg kalau punya, contoh: 'assets/audio/island.mp3'
  music: { title: '', museum: '', island: '', battle: '', boss: '', ending: '' },

  // ---- SUASANA (dark fantasy) ----------------------------------------
  // multiply = pewarna gelap global, tint = kabut, vignette = gelap di tepi, motes = jumlah debu/bara
  mood:       { multiply:'#97a3c2', tint:'rgba(16,26,54,.24)', vignette:.62, motes:46 },
  moodIndoor: { multiply:'#c0b0a4', tint:'rgba(30,14,8,.10)',  vignette:.6,  motes:22 },

  // ---- WARNA TILE & DUNIA --------------------------------------------
  // Ganti kode warna di sini → seluruh tile hasil generate langsung berubah.
  colors: {
    grass:  ['#58a43e', '#4a9136', '#6dba4e'],     // dasar, gelap, terang
    sand:   ['#e8d29a', '#d8bd80', '#f4e4b4'],
    water:  ['#3aa0d8', '#2d86c0', '#8fd6f2'],     // dasar, gelap, gelombang
    deep:   ['#1f5f9e', '#194d84', '#3a85c4'],
    path:   ['#b58a58', '#a0774a', '#cfa772'],
    rock:   ['#8a8f96', '#6f757c', '#a9aeb4'],
    stone:  ['#9b8f84', '#7d7268', '#b9aea2'],
    wood:   ['#a8693a', '#8b5530', '#c58850'],
    marble: ['#ece6d8', '#d4cdbb', '#f8f4ea'],
    fort:   ['#a8643f', '#8a4e30', '#c4805a'],     // dinding benteng (batu laterit)
    outline:'#1a1620'
  },

  // ---- TAMPILAN KARAKTER ---------------------------------------------
  // outfit: shirt | sarung | bodo | armor | robe     hat: songkok | bun | helmet | headband | none
  // held: staff | spear | fan | none
  characters: {
    'char.player':     { outfit:'shirt', shirt:'#2f9aa0', pants:'#33405a', hair:'#241810', pack:'#c0523a', hat:'none' },
    'char.elder':      { outfit:'robe2', shirt:'#f2ead6', hair:'#f2f2f2', beard:true, hat:'songkok', held:'staff', skin:'#d9a077' },
    'char.villagerM':  { outfit:'sarung', shirt:'#e9e4d2', sarung:['#7a1f2b','#d9b34a'], hat:'songkok', hair:'#1c1410' },
    'char.villagerF':  { outfit:'bodo', shirt:'#e8527a', sarung:['#2a6f5a','#e6c05a'], hat:'bun', hair:'#1c1410' },
    'char.dancer':     { outfit:'bodo', shirt:'#f0a22a', sarung:['#a8203a','#f2d36b'], hat:'bun', hair:'#150f0c', held:'fan' },
    'char.guide':      { outfit:'shirt', shirt:'#2c4f85', pants:'#26334d', hair:'#1c1410', hat:'none' },
    'char.shipwright': { outfit:'sarung', shirt:'#b94a3a', sarung:['#23456e','#d8d0b0'], hat:'headband', hair:'#2a1c14', skin:'#cf9468' },
    'char.vendor':     { outfit:'bodo', shirt:'#4aa66a', sarung:['#6a3a18','#e4c070'], hat:'bun', hair:'#2a1c14' },
    'char.scribe':     { outfit:'sarung', shirt:'#2b2f3d', sarung:['#35507a','#d9c07a'], hat:'songkok', hair:'#1c1410', held:'staff2' },
    'char.toraja':     { outfit:'sarung', shirt:'#1e1e24', sarung:['#a8201c','#f1e6c8'], hat:'headband', hair:'#d8d8d8', beard:true },
    'char.raka':       { outfit:'armor', shirt:'#8c2a2a', pants:'#4a1f1f', hair:'#1b1210', hat:'helmet', held:'spear', skin:'#c88a5c' },
    'char.hezkel':     { outfit:'robe', shirt:'#2a1646', hair:'#000', hat:'hood', glow:'#ff4fd8' }
  },

  // ---- STAT BATTLE ----------------------------------------------------
  battle: {
    player:  { hp:70, hpPer:12, atk:12, atkPer:3, def:3, defPer:1 },
    xpNeed:  lvl => 30 + lvl * 15,
    startBag:{ barongko:3, kopi:2 },
    items: {
      barongko: { name:'Barongko',     desc:'Kue pisang khas Bugis. Pulihkan 45 HP.', heal:45 },
      kopi:     { name:'Kopi Kalosi',  desc:'Kopi Enrekang. Serangan +40% selama 3 giliran.', buff:3 }
    },
    // elem: angin / cahaya / api / tanah / bayangan / netral
    elemChart: { angin:{ tanah:1.5, bayangan:0.75 }, cahaya:{ bayangan:2.0 }, api:{ bayangan:1.5 } },
    moves: {
      tebas:  { name:'Tebas Angin',    elem:'angin',  power:1.0, acc:95, pp:20, need:'badik',  desc:'Tebasan Badik Ta\'ang.' },
      cahaya: { name:'Sinar Salokoa',   elem:'cahaya', power:1.6, acc:85, pp:5,  need:'saloka', desc:'Cahaya mahkota. Ampuh lawan bayangan.' },
      sulapa: { name:'Tendangan Sulapa\'', elem:'netral', power:0.7, acc:100, pp:99, desc:'Gerakan dasar. Tidak pernah habis.' },
      siri:   { name:'Siri\' (Bertahan)', kind:'guard', pp:8, acc:100, desc:'Kurangi 60% damage giliran berikutnya.' }
    }
  }
};

// =====================================================================
//  ENEMY  (wild = bayangan di map, boss = Raka & Hezkel)
// =====================================================================
const ENEMIES = {
  bayangan: {
    name:'Bayangan Lupa', kind:'mob', sheet:'mob.bayangan', level:1, hp:30, atk:7, def:1, elem:'netral', xp:24, bg:'wild', quiz:'easy',
    moves:[ { name:'Terkam', power:1.0, acc:90 }, { name:'Kabut Lupa', power:0.8, acc:100 } ],
    drop:{ barongko:0.3 }
  },
  raka: {
    name:'Raka', title:'Penjaga Benteng', kind:'char', sheet:'char.raka', level:4, hp:115, atk:12, def:4, elem:'tanah', xp:0, bg:'fort', quiz:'easy', boss:true,
    moves:[
      { name:'Tusukan Tombak',   power:1.0, acc:95 },
      { name:'Hentakan Benteng', power:1.35, acc:85 },
      { name:'Aba-aba Perang',   kind:'charge', msg:'Raka mengangkat tombaknya tinggi-tinggi... Waspada!' }
    ],
    pattern:[0,1,2,1,0,2]
  },
  hezkel: {
    name:'Hezkel', title:'Bayangan Terakhir', kind:'char', sheet:'char.hezkel', level:7, hp:170, atk:15, def:6, elem:'bayangan', xp:0, bg:'volcano', quiz:'hard', boss:true,
    moves:[
      { name:'Cakar Bayangan', power:1.0, acc:95 },
      { name:'Api Hitam',      power:1.4, acc:85 },
      { name:'Pusaran Malam',  kind:'charge', msg:'Bayangan di sekeliling Hezkel berputar menggila... Waspada!' },
      { name:'Telan Cahaya',   power:0.8, acc:95, drain:0.5 }
    ],
    pattern:[0,3,1,2,1,3,2],
    phase2:{ at:0.5, atkBoost:1.3, msg:'Hezkel meraung! Bayangannya membesar menutupi langit!' }
  }
};

// =====================================================================
//  KUIS BUDAYA  (dipakai di menu KUIS saat battle)  q=soal  o=pilihan  a=index benar
// =====================================================================
const QUIZ = {
  easy: [
    { q:'Apa ibu kota Provinsi Sulawesi Selatan?', o:['Makassar','Parepare','Palopo','Watampone'], a:0 },
    { q:'Kapal layar tradisional Bugis-Makassar yang terkenal hingga mancanegara?', o:['Pinisi','Jukung','Sampan','Lancang Kuning'], a:0 },
    { q:'Rumah adat suku Toraja disebut?', o:['Tongkonan','Joglo','Rumah Gadang','Honai'], a:0 },
    { q:'Pakaian adat perempuan Bugis-Makassar yang berwarna cerah dan longgar?', o:['Baju Bodo','Kebaya Encim','Ulos','Baju Kurung'], a:0 },
    { q:'Sup jeroan sapi khas Makassar yang disantap dengan ketupat?', o:['Coto Makassar','Rawon','Soto Betawi','Gudeg'], a:0 },
    { q:'Senjata tradisional khas Bugis-Makassar?', o:['Badik','Rencong','Mandau','Kujang'], a:0 },
    { q:'Kue pisang kukus khas Bugis yang disajikan dalam daun pisang?', o:['Barongko','Klepon','Lemper','Serabi'], a:0 },
    { q:'Rumah tradisional Bugis berbentuk?', o:['Rumah panggung','Rumah susun','Rumah joglo','Rumah limas'], a:0 },
    { q:'Atap Tongkonan berbentuk menyerupai?', o:['Perahu','Pelana kuda','Payung','Tanduk rusa'], a:0 }
  ],
  hard: [
    { q:'Aksara tradisional suku Bugis-Makassar disebut?', o:['Lontara','Hanacaraka','Rejang','Kawi'], a:0 },
    { q:"Upacara pemakaman adat Toraja yang terkenal?", o:["Rambu Solo'",'Ngaben','Sekaten','Seren Taun'], a:0 },
    { q:'Naskah epos Bugis yang termasuk karya sastra terpanjang di dunia?', o:['I La Galigo','Negarakertagama','Sutasoma','Hikayat Hang Tuah'], a:0 },
    { q:"Falsafah Bugis-Makassar yang bermakna harga diri dan solidaritas?", o:["Siri' na Pacce",'Tri Hita Karana','Dalihan Na Tolu','Pela Gandong'], a:0 },
    { q:'Sultan Hasanuddin dijuluki?', o:['Ayam Jantan dari Timur','Harimau dari Barat','Elang dari Utara','Banteng dari Selatan'], a:0 },
    { q:'Tarian klasik Kerajaan Gowa dengan gerakan lemah lembut?', o:['Pakarena','Saman','Kecak','Pendet'], a:0 },
    { q:'Benteng Rotterdam di Makassar dahulu bernama?', o:['Benteng Ujung Pandang','Benteng Vredeburg','Benteng Marlborough','Benteng Pendem'], a:0 },
    { q:'Kerajaan kembar yang bersatu dengan Gowa di abad ke-16?', o:['Tallo','Bone','Luwu','Wajo'], a:0 },
    { q:'Perjanjian 1667 antara Kerajaan Gowa dan VOC disebut?', o:['Perjanjian Bongaya','Perjanjian Giyanti','Perjanjian Linggarjati','Perjanjian Renville'], a:0 },
    { q:'Mahkota kebesaran Raja Gowa disebut?', o:['Salokoa','Siger','Makuta','Kuluk'], a:0 },
    { q:'Berapa jumlah layar pada kapal pinisi tradisional?', o:['7','3','5','9'], a:0 }
  ]
};

// =====================================================================
//  PUSAKA (3 artefak)  — lore muncul di kartu saat dapat artefak
// =====================================================================
const ITEMS = {
  badik: { name:"BADIK TA'ANG", sub:'(KERIS ANGIN)', elem:'ELEMEN: ANGIN', icon:'item.badik', lore:[
    ['TENTANG PUSAKA INI',"Badik Ta'ang (Keris Angin) adalah pusaka rekaan dalam game ini. Namanya tidak tercatat sebagai pusaka sejarah, tetapi bentuknya terinspirasi dari badik, belati tradisional suku Bugis dan Makassar di Sulawesi Selatan."],
    ['BADIK DALAM BUDAYA BUGIS-MAKASSAR',"Badik umumnya terdiri dari bilah, gagang, dan sarung. Bilahnya relatif pendek dan banyak yang sedikit melengkung, sedangkan gagangnya sering berujung melengkung. Selain sebagai senjata, badik secara tradisional dibawa sebagai pelengkap busana adat laki-laki."],
    ["MAKNA: SIRI'","Badik lekat dengan siri', nilai harga diri dan martabat yang dijunjung tinggi masyarakat Bugis-Makassar. Karena itu badik dipandang bukan sekadar alat, melainkan lambang tanggung jawab: dibawa dengan hormat dan tidak dipakai sembarangan. (Elemen Angin adalah rancangan game, bukan bagian dari tradisi aslinya.)"]
  ] },
  saloka: { name:'SALOKOA', sub:'(MAHKOTA CAHAYA)', elem:'ELEMEN: CAHAYA', icon:'item.saloka', lore:[
    ['ASAL-USUL',"Salokoa adalah mahkota kebesaran Raja Gowa, salah satu kerajaan terbesar di Sulawesi Selatan. Menurut tradisi, pemakai pertamanya adalah Tumanurung Bainea, raja Gowa yang pertama. Mahkota ini diperkirakan dibuat pada abad ke-14."],
    ['WUJUDNYA',"Mahkota ini terbuat dari emas murni, berbentuk kerucut, bertatahkan 250 batu mulia, dan beratnya sekitar 1.768 gram. Di game ia disebut Mahkota Cahaya; elemen Cahaya adalah rancangan game."],
    ['RITUAL PENIMBANGAN',"Salokoa disimpan di Museum Balla Lompoa, Gowa, dan dibersihkan dalam upacara adat Accera' Kalompoang. Pada puncak upacara, mahkota ini ditimbang. Masyarakat percaya, jika beratnya naik maka Gowa akan makmur, sedangkan jika turun dikhawatirkan datang malapetaka."]
  ] },
  ponto: { name:'PONTO JANGA-JANGAYA', sub:'(GELANG NAGA API)', elem:'ELEMEN: API', icon:'item.ponto', lore:[
    ['ASAL-USUL',"Ponto Janga-Jangaya adalah gelang pusaka Kerajaan Gowa. Jumlahnya empat buah dan bentuknya menyerupai naga yang melingkar, dengan kepala naga pada gelangnya."],
    ['BAGIAN DARI KALOMPOANG',"Gelang ini termasuk dalam lima belas pusaka (kalompoang) Kerajaan Gowa, bersama Salokoa, Sudanga (senjata raja), kalung emas Tobo Kalukua, dan perhiasan emas lainnya. Semuanya disimpan di Museum Balla Lompoa."],
    ['KEPERCAYAAN & GAME',"Masyarakat Makassar di Gowa meyakini pusaka kerajaan menyimpan kekuatan sakti, sehingga dirawat lewat upacara Accera' Kalompoang. Elemen Api dan julukan Gelang Naga Api adalah kreasi game, terinspirasi dari bentuk naga pada gelang aslinya."]
  ] }
};

// =====================================================================
//  ALUR CERITA  — objektif (teks kecil di pojok kiri atas) per tahap
// =====================================================================
const OBJECTIVES = [
  'Keliling museum, lalu lihat lukisan aneh di ujung ruangan.',
  "Temukan Badik Ta'ang di rumah adat kampung (arah timur).",
  'Buka Segel Angin di Benteng (timur) dan kalahkan Raka.',
  'Daki ke Gerbang Cahaya di gunung utara. Hadapi penjaga terakhir.',
  'Kembali ke tempat ritual di luar lapangan Hezkel.',
  'Selesai.'
];

// Cerita. Tulis ulang bebas — {name} = nama pemain.
const STORY = {
  museumGuide: [
    'Selamat datang di Museum La Galigo, {name}! Di sini tersimpan jejak sejarah dan budaya Sulawesi Selatan.',
    'Silakan keliling dulu. Ada model kapal pinisi, badik, baju bodo, sampai naskah Lontara.',
    'Oh ya... di ujung ruangan ada satu lukisan yang katanya "aneh". Banyak pengunjung betah memandanginya. Coba lihat, deh.'
  ],
  museumGuide2: ['Lukisannya ada di tengah dinding ujung ruangan, ya. Jangan lama-lama melamun!'],
  museumLeave:  [{ w:'p', t:'Belum. Aku penasaran sama lukisan aneh itu dulu...' }],
  weirdPainting: [
    { w:'p', t:'Lukisan apa ini...? Warnanya kayak berputar-putar.' },
    { w:'p', t:'Eh? Kok... makin cepat?!' }
  ],
  arrive: [
    { w:'n', t:'...' },
    { w:'p', t:'Aduh, kepalaku. Ini di mana?! Tadi aku kan di museum!' }
  ],
  elderFirst: [
    'Akhirnya kau datang, Nak. Jangan takut.',
    'Kau berada di Tana Ugi, dunia yang menyimpan ingatan Sulawesi Selatan.',
    'Jalan pulangmu hanya terbuka di tempat ritual, di utara pulau ini. Tapi ia hanya menyala jika tiga pusaka dibawa ke sana.',
    "Pusaka pertama, Badik Ta'ang, tersimpan di rumah adat di kampung. Ikuti jalan setapak ke timur.",
    'Pusaka kedua dijaga Raka di benteng. Pusaka ketiga dijaga bayangan di gunung. Kenali budayamu, dan kau akan menang.',
    'Jalan dengan WASD / panah. Tahan Shift untuk lari. Tekan E atau Spasi untuk bicara dan berinteraksi.'
  ],
  elderHints: [
    [],
    ["Rumah adat itu ada di kampung, ke timur dari sini. Cari rumah panggung yang paling besar."],
    ["Segel Angin ada di gerbang Benteng, jauh di timur. Badik Ta'ang akan membukanya."],
    ["Gerbang Cahaya ada di gunung utara. Mahkota Salokoa akan membukanya. Hati-hati, Hezkel itu bayangan; cahaya yang menakutkan baginya."],
    ['Pergilah ke tempat ritual, di luar lapangan Hezkel. Letakkan ketiga pusaka di sana.'],
    []
  ],
  gateNeedBadik: [{ w:'n', t:'Segel Angin menutup gerbang. Ukiran angin di pintunya berpendar samar...' }, { w:'p', t:'Sepertinya butuh semacam kunci. Mungkin Badik Ta\'ang?' }],
  gateOpenBadik: [{ w:'n', t:"Badik Ta'ang bergetar... Angin berputar di ukiran gerbang, dan segel itu terbuka!" }],
  gateNeedSaloka: [{ w:'n', t:'Segel Cahaya menutup lorong ini. Ukiran mataharinya redup...' }, { w:'p', t:'Mahkota Salokoa. Itu yang diminta Puang Matoa.' }],
  gateOpenSaloka: [{ w:'n', t:'Salokoa bersinar! Cahaya mengalir ke ukiran matahari dan segel itu pecah!' }],
  raka: {
    intro: ['Siapa yang berani melangkah ke aula ini?', "Kau membawa Badik Ta'ang... pusaka angin itu. Tapi apakah kau mengenal tanah yang melahirkannya?", 'Tunjukkan! Bukan hanya dengan pedang, tapi dengan ingatan!'],
    lose:  ['Hahaha! Kau belum cukup mengenal budayamu. Coba lagi!'],
    win:   ['Mustahil... kau mengenal budaya ini dengan baik.', 'Terimalah Salokoa, mahkota cahaya. Jalan menuju gunung utara telah terbuka.'],
    after: ['Pergilah, pewaris pusaka. Gerbang Cahaya menunggumu di utara.']
  },
  hezkel: {
    intro: ['Akhirnya kau tiba, pembawa pusaka.', 'Aku penjaga terakhir. Aku adalah semua yang terlupakan.', 'Cahayamu itu... akan kupadamkan!'],
    lose:  ['Bayangan menelanmu... bangkitlah dan coba lagi.'],
    win:   ['Cahayamu... terlalu terang untuk kupadamkan.', 'Ambil Ponto Janga-Jangaya. Pulanglah, pewaris pusaka.']
  },
  ritualEmpty: [
    { w:'n', t:'Lingkaran batu kuno. Tiga tiang bertakik menunggu pusaka diletakkan.' },
    { w:'p', t:'Ini tempat ritualnya. Aku butuh Badik, Salokoa, dan Ponto.' }
  ],
  ritualGo: [
    { w:'n', t:'Kau meletakkan Badik Ta\'ang, Salokoa, dan Ponto Janga-Jangaya di tiga tiang...' }
  ],
  ritualElder: [
    'Pusaka telah bersatu kembali. Terima kasih sudah menjaga ingatan tanah ini, Nak.',
    'Ingatlah selalu: siri\' na pacce. Harga diri dan rasa senasib. Itulah jantung budaya ini.',
    'Pulanglah.'
  ],
  epilogue: [
    { w:'g', t:'Eh, kamu kok melamun di depan lukisan itu? Sudah ketemu yang "aneh"?' },
    { w:'p', t:'...Pak, lukisan ini tadi... ah, sudahlah.' },
    { w:'n', t:"Di saku jaketmu ada selembar daun lontar yang bertuliskan: \"Siri' na Pacce\"." }
  ],
  endTitle: 'TAMAT',
  endText: "Pusaka telah kembali. Perjalananmu selesai.\nTerima kasih sudah bermain.",
  endFacts: [
    "Badik: belati tradisional Bugis-Makassar, lambang siri' (harga diri).",
    "Salokoa: mahkota emas Raja Gowa, disimpan di Museum Balla Lompoa.",
    'Ponto Janga-Jangaya: gelang naga, bagian dari 15 pusaka Kalompoang Gowa.',
    "Siri' na Pacce: harga diri dan rasa senasib-sepenanggungan."
  ]
};

// =====================================================================
//  NPC  — id, map, posisi tile (tx,ty), nama, sheet, wander (tile), talk()
//  talk: array dialog, atau fungsi(S) yang mengembalikan array.
//  baris dialog: 'teks'  |  {w:'p'|'n'|'g', t:'teks'}  |  {do: async()=>{...}}
// =====================================================================
const NPCS = [
  { id:'guide', map:'museum', tx:9, ty:6, dir:0, name:'Pak Rahmat', sheet:'char.guide', talk:S => S.flags.guideTalked ? STORY.museumGuide2 : [...STORY.museumGuide, { do: async()=>{ S.flags.guideTalked = true; } }] },

  { id:'elder', map:'island', tx:27, ty:57, dir:0, name:'Puang Matoa', sheet:'char.elder', talk:S => STORY.elderHints[S.stage] && STORY.elderHints[S.stage].length ? STORY.elderHints[S.stage] : ['Pergilah, Nak. Jalanmu sudah jelas.'] },

  { id:'indo', map:'island', tx:41, ty:50, dir:3, name:"Indo' Tenri", sheet:'char.villagerF', wander:2, talk:S => [
      "Selamat datang di kampung, Nak! Lihat rumah panggung itu? Orang Bugis menyebutnya bola.",
      "Rumah Bugis dibagi tiga: rakkeang (loteng, simpan padi dan pusaka), ale bola (ruang tinggal), dan awa bola (kolong di bawah lantai).",
      !S.flags.gotBarongko ? "Ini, bawa barongko, kue pisang khas Bugis. Buat bekal." : "Istirahatlah di bale-bale itu kalau lelah, ya.",
      { do: async()=>{ if(!S.flags.gotBarongko){ S.flags.gotBarongko = true; S.bag.barongko = (S.bag.barongko||0)+2; UI.toast('Dapat Barongko x2'); } } }
  ] },
  { id:'ngoyo', map:'island', tx:50, ty:55, dir:2, name:'Daeng Ngoyo', sheet:'char.villagerM', wander:3, talk:S => [
      "Panen tahun ini bagus! Kami akan adakan Mappadendang, pesta syukur panen.",
      "Padi ditumbuk di lesung panjang dengan alu, sampai terdengar irama yang meriah. Makna dan suasananya bikin satu kampung ikut bergembira."
  ] },
  { id:'scribe', map:'island', tx:38, ty:46, dir:0, name:'La Pasewo', sheet:'char.scribe', talk:S => [
      "Aku penyalin naskah. Orang Bugis-Makassar punya aksara sendiri, namanya Lontara.",
      "Bentuknya tidak seperti huruf biasa. Di balik naskahnya tersimpan epos I La Galigo yang termasuk karya sastra terpanjang di dunia.",
      "Nama museum di dunia asalmu pun diambil dari epos itu, lho."
  ] },
  { id:'dancer', map:'island', tx:50, ty:49, dir:0, name:'Andi Tenri', sheet:'char.dancer', wander:1, talk:S => [
      "Aku sedang latihan Pakarena, tarian klasik dari Kerajaan Gowa.",
      "Geraknya lemah lembut dan penuh kendali. Penari sering membawa kipas, dan gerakannya mengalir seperti memberi hormat pada leluhur."
  ] },
  { id:'coto', map:'island', tx:55, ty:50, dir:2, name:'Mama Coto', sheet:'char.vendor', talk:S => [
      "Coto Makassar, Nak! Sup jeroan sapi dengan bumbu rempah yang kental, dimakan dengan ketupat atau burasa.",
      "Kalau mau yang lain, ada konro juga. Iga sapi berkuah gelap yang sedap!"
  ] },
  { id:'shipwright', map:'island', tx:0, ty:0, dir:0, name:'Puang Bira', sheet:'char.shipwright', place:'harbor', talk:S => [
      "Itu kapal pinisi, karya orang-orang dari Bira, Bulukumba.",
      "Pinisi punya dua tiang dan tujuh layar. Pembuatannya mengandalkan ilmu turun-temurun, dan seni membuat perahu Sulawesi Selatan ini sudah diakui UNESCO pada 2017.",
      "Dengan kapal seperti itulah pelaut Bugis-Makassar menjelajahi lautan Nusantara."
  ] },
  { id:'ambe', map:'island', tx:27, ty:32, dir:0, name:"Ambe' Tandi", sheet:'char.toraja', talk:S => [
      "Selamat datang di kampung Toraja. Itu Tongkonan, rumah adat kami.",
      "Atapnya melengkung seperti perahu dan dihias ukiran berwarna merah, hitam, kuning, dan putih. Tongkonan melambangkan ikatan keluarga dan leluhur.",
      "Upacara Rambu Solo' adalah upacara pemakaman adat kami, dijalani penuh rasa hormat."
  ] },
  { id:'fortghost', map:'island', tx:94, ty:62, dir:3, name:'Karaeng Bayo', sheet:'char.villagerM', talk:S => [
      "Benteng di depanmu dulu bernama Benteng Ujung Pandang, dibangun Kerajaan Gowa-Tallo pada abad ke-16.",
      "Setelah Perjanjian Bongaya tahun 1667, Belanda mengambil alih dan menamainya Fort Rotterdam. Sultan Hasanuddin, 'Ayam Jantan dari Timur', melawan sampai akhir.",
      S.items.badik ? "Segel Angin menunggumu di gerbang itu." : "Gerbang itu tersegel. Hanya pusaka angin yang bisa membukanya."
  ] },
  { id:'raka', map:'island', tx:94, ty:42, dir:0, name:'Raka', sheet:'char.raka', boss:'raka', talk:S => S.flags.rakaDown ? STORY.raka.after : STORY.raka.intro }
];

// Papan petunjuk di map: map, tx, ty, nama, teks
const SIGNS = [
  { map:'island', tx:35, ty:51, text:"KAMPUNG BUGIS\nRumah panggung (bola) dibangun dari kayu, tinggi di atas tanah agar sejuk dan aman dari banjir." },
  { map:'island', tx:79, ty:34, text:"TEMPAT RITUAL\nTiga tiang menunggu pusaka: Badik Ta'ang, Salokoa, Ponto Janga-Jangaya." },
  { map:'island', tx:92, ty:61, text:"BENTENG KARAENG\n'Pusaka angin dikunci dengan angin. Hanya yang membawa badik boleh lewat.'" },
  { map:'island', tx:76, ty:24, text:"GERBANG CAHAYA\nHanya mereka yang membawa mahkota cahaya boleh mendaki kawah." },
  { map:'island', tx:29, ty:31, text:"KAMPUNG TORAJA\nTongkonan: rumah adat Toraja beratap melengkung seperti perahu." },
  { map:'island', tx:0, ty:0, place:'harborSign', text:"PELABUHAN BIRA\nTempat kapal pinisi bersandar." }
];

// Isi pameran museum: map, tx, ty, teks
const MUSEUM_EXHIBITS = {
  case1: "BADIK\nBelati tradisional Bugis-Makassar. Bukan sekadar senjata, badik dibawa sebagai lambang siri' (harga diri).",
  case2: "BAJU BODO\nPakaian adat perempuan Bugis-Makassar yang longgar dan cerah. Warnanya dulu menandakan usia dan status pemakainya.",
  case3: "NASKAH LONTARA\nNaskah beraksara Lontara di atas daun lontar. Salah satunya memuat epos I La Galigo.",
  case4: "SONGKOK RECCA\nPeci khas Bugis (songkok to Bone) dengan sulaman benang emas, dipakai pada acara adat.",
  ship:  "MODEL KAPAL PINISI\nKapal layar tradisional Bugis-Makassar, dua tiang dan tujuh layar, dibuat oleh pengrajin Bulukumba.",
  statue:"PATUNG PELAUT\nPelaut Bugis-Makassar terkenal menjelajahi Nusantara hingga pantai utara Australia.",
  p1:"LUKISAN: Pelabuhan Makassar tempo dulu.",
  p2:"LUKISAN: Tarian Pakarena.",
  p3:"LUKISAN: Rumah panggung di tengah sawah.",
  p4:"LUKISAN: Tongkonan Toraja di kaki bukit."
};
