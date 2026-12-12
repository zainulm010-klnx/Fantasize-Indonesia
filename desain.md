# Desain & Perencanaan Sistem: Gamified Learning Web (Client-Side)

Dokumen ini merupakan cetak biru (*blueprint*) teknis dan desain produk untuk membangun aplikasi web pembelajaran bergaya *role-playing game* (RPG) ringan menggunakan **HTML5, CSS3, dan Vanilla JavaScript** sepenuhnya di sisi klien (*browser*), tanpa ketergantungan pada *server backend* atau basis data eksternal.

---

## 1. Visi & Tujuan Produk

Mengubah pengalaman manajemen jadwal belajar dan penyelesaian tugas menjadi aktivitas yang interaktif, terstruktur, dan memotivasi melalui mekanika permainan (**XP**, **Level**, **Koin**, **Daily Streak**, **Badge**, dan **Kustomisasi Avatar**), sambil menjaga kejelasan struktur jadwal kegiatan harian serta pelacakan progres belajar secara konsisten.

### Target Pengalaman Pengguna
* **Ringan & Instan:** Dapat langsung dibuka di peramban (termasuk secara lokal/offline) tanpa proses login atau instalasi.
* **Umpan Balik Visual Cepat:** Setiap tugas yang diselesaikan langsung memicu pembaruan bilah XP, saldo koin, statistik belajar, serta notifikasi *Level Up*.
* **Portabel & Aman di Klien:** Data tersimpan otomatis di `localStorage` dan dapat dicadangkan atau dipindahkan antar perangkat melalui fitur **Export/Import JSON**.

---

## 2. Arsitektur Teknis (Pure HTML/CSS/JS)

Aplikasi berjalan sepenuhnya di sisi klien dengan memanfaatkan API bawaan peramban:
* **Antarmuka (UI):** HTML5 semantik + CSS Grid/Flexbox dengan pendekatan desain ala *Game HUD (Heads-Up Display)*.
* **Logika & State Management:** Vanilla JavaScript (ES6+ Modules) yang mengelola satu objek *state* terpusat (`AppState`) dengan pola *single source of truth* (setiap perubahan state memicu penyimpanan ke `localStorage` dan *re-render* UI terkait).
* **Persistensi Data:** `window.localStorage` untuk menyimpan seluruh data pengguna secara otomatis dalam format string JSON.
* **Portabilitas Data:** Fitur **Export JSON** (unduh berkas `.json`) dan **Import JSON** (unggah + validasi skema) serta opsi **Reset Data**.
* **Sistem Avatar:** SVG Modular berlapis (*layered SVG*) yang bagian-bagiannya dimanipulasi secara dinamis lewat DOM JavaScript.

### Struktur Direktori Proyek
```text
project101/
├── index.html              # Dokumen utama (HUD, Panel Jadwal, Quest Board, Modal Avatar & Form)
├── css/
│   ├── variables.css       # Palet warna tema game, tipografi, ukuran spacing, radius, shadow
│   ├── layout.css          # Struktur grid responsif 3 kolom (Desktop) & bertumpuk (Tablet/Mobile)
│   └── components.css      # Styling kartu quest, progress bar XP, timeline jadwal, avatar, modal, toast
├── js/
│   ├── config.js           # Konstanta game (rumus XP, hadiah & penalti, katalog item avatar, daftar badge)
│   ├── storage.js          # Fungsi save, load, reset, export, dan import localStorage per user + validasi skema
│   ├── auth.js             # Registrasi, login, logout, hashing sandi, dan isolasi akun multi-user
│   ├── avatar.js           # Renderer & logika kustomisasi/pembelian karakter SVG
│   ├── questManager.js     # Logika tambah, edit, selesaikan, hapus quest & kalkulasi XP/Level/Streak
│   ├── scheduleManager.js  # Logika manajemen jadwal kegiatan harian/mingguan & status waktu
│   └── main.js             # Entry point, inisialisasi AppState, event binding, sinkronisasi render UI
└── desain.md               # Dokumen desain dan perencanaan ini
```

---

## 3. Mekanika Gamifikasi (*Core Game Loop*)

```text
[1. Perencanaan] ──▶ [2. Eksekusi] ──▶ [3. Hadiah & Progres] ──▶ [4. Kustomisasi]
  Buat Jadwal &        Jalankan Sesi     +XP, +Koin, Level Up,      Buka & Pasang
  Daftar Quest         & Selesaikan      Daily Streak & Badge       Item Avatar SVG
```

1. **Perencanaan (*Schedule & Quest Setup*):** Pengguna memasukkan jadwal belajar/kelas serta daftar tugas perkembangan (*quest*) beserta kategori dan tenggatnya.
2. **Eksekusi (*Action*):** Pengguna menjalankan kegiatan sesuai jadwal harian dan menandai *quest* yang telah diselesaikan.
3. **Hadiah (*Reward*):**
   * Menyelesaikan *quest* memberikan poin **XP** dan **Koin** sesuai tingkat kesulitan/kategori.
   * Akumulasi XP menaikkan **Level Player**.
   * Menyelesaikan minimal 1 *quest* per hari mempertahankan atau menambah **Daily Streak**.
   * Pencapaian tertentu membuka **Badge** (*achievement*).
4. **Kustomisasi & Progres (*Progression*):** Koin hasil belajar atau pencapaian level digunakan untuk membuka item kosmetik baru (latar belakang, pakaian, aksesori, gaya rambut) di *Wardrobe/Shop* dan memasangnya pada **Avatar**.

### Formula Sistem Level, Hadiah & Hukuman (Penalti)
* **Kebutuhan XP per Level:**
  $$\text{XP}_{\text{next}} = \text{Level} \times 100$$
  *(Contoh: Level 1 ke 2 butuh 100 XP, Level 2 ke 3 butuh 200 XP, Level 3 ke 4 butuh 300 XP).*
* **Mekanisme *Carry-Over* & *Multi-Level Up*:**
  * Jika `currentXp >= Level * 100`, maka `currentXp -= Level * 100` dan `level += 1` (diulang dalam `while` jika XP berlebih cukup untuk naik lebih dari 1 level sekaligus).
  * Setiap kali naik level, aplikasi memicu notifikasi/modal **Level Up!** dan memeriksa apakah ada item avatar/badge berbasis level yang ikut terbuka.
* **Sistem HP Avatar & Hukuman (*Penalty System*):**
  * Avatar memiliki energi/nyawa **HP (`100 / 100`)** yang memengaruhi ekspresi wajah (`Prima` ≥ 70 HP, `Lelah` 40–69 HP, `Terluka` < 40 HP).
  * **Quest Terlewat Tenggat (`dueDate < hari ini` & belum selesai):**
    * `Daily`: **-15 HP**, **-10 XP**, **-5 Koin**
    * `Main`: **-25 HP**, **-20 XP**, **-10 Koin**
    * `Boss`: **-35 HP**, **-40 XP**, **-20 Koin**
  * **Jadwal Belajar Terlewat (tanggal lewat & belum dicatat):** **-10 HP**, **-5 XP**, **-5 Koin**.
  * **Daily Streak Terputus:** **-15 HP** per hari bolos (maks. 3 hari per pengecekan), **-10 XP**, **-10 Koin**.
  * **Avatar Kelelahan (`HP = 0`):** Kehilangan **-25 Koin**, `currentXp` direset ke `0`, lalu avatar bangkit dengan `30 HP`.
  * **Pemulihan HP:** Menyelesaikan quest (`+10` / `+20` / `+35 HP`), mencatat jadwal belajar (`+10 HP`), atau menggunakan **Ramuan Pemulih** (`30 Koin` → `+40 HP`).
* **Pembatalan Centang (*Uncheck Quest*):**
  * Untuk mencegah eksploitasi XP/Koin/HP berulang, pembatalan status selesai pada *quest* mengurangi kembali XP, Koin, dan pemulihan HP yang sebelumnya diberikan (dengan batas aman `coins >= 0` dan `level >= 1`).

### Kategori & Nilai Quest
| Kategori | Deskripsi Penggunaan | Hadiah XP | Hadiah Koin | Warna Aksen |
| :--- | :--- | :---: | :---: | :--- |
| **Daily Quest** (`daily`) | Target harian singkat (latihan soal, membaca 1 sub-bab) | **+20 XP** | **+10 Koin** | Hijau Zamrud |
| **Main Quest** (`main`) | Materi inti atau tugas mingguan | **+50 XP** | **+25 Koin** | Biru Safir |
| **Boss / Milestone** (`boss`) | Ujian, proyek besar, atau evaluasi akhir modul | **+150 XP** | **+80 Koin** | Emas / Ungu Epik |

### Aturan Daily Streak
* Setiap kali pengguna menyelesaikan *quest* pada tanggal lokal `today` (`YYYY-MM-DD`):
  * Jika `lastActiveDate === today`: `streakDays` tetap (sudah aktif hari ini).
  * Jika `lastActiveDate === yesterday`: `streakDays += 1` dan `lastActiveDate = today`.
  * Jika `lastActiveDate` kosong atau lebih lama dari kemarin: `streakDays = 1` dan `lastActiveDate = today`.
* Saat aplikasi dibuka di hari baru, jika selisih hari antara `lastActiveDate` dan `today` lebih dari 1 hari, `streakDays` direset menjadi `0` pada tampilan status (hingga pengguna menyelesaikan *quest* hari ini).

### Katalog Item Avatar & Badge (`config.js`)
* **Contoh Item Kosmetik Avatar:**
  * **Latar Belakang (`bg_*`):** `bg_forest` (Default/Gratis), `bg_study` (Ruang Belajar - 30 Koin), `bg_library` (Perpustakaan - 60 Koin), `bg_space` (Observatorium - 120 Koin).
  * **Pakaian (`outfit_*`):** `outfit_basic` (Kaos Pemula - Default/Gratis), `outfit_coder` (Jaket Coder - 50 Koin), `outfit_scholar` (Jubah Peneliti - 100 Koin), `outfit_mage` (Jubah Penyihir Ilmu - 180 Koin).
  * **Aksesori (`acc_*`):** `acc_none` (Tanpa Aksesori - Default/Gratis), `acc_glasses` (Kacamata Fokus - 40 Koin), `acc_headphones` (Headphone - 75 Koin), `acc_grad_cap` (Topi Wisuda - 150 Koin), `acc_crown` (Mahkota Level 5+ - 250 Koin).
* **Daftar Badge (*Achievements*):**
  * *First Step*: Menyelesaikan 1 *quest* pertama.
  * *Consistent Scholar*: Mencapai *Daily Streak* 3 hari berturut-turut.
  * *Flame Keeper*: Mencapai *Daily Streak* 7 hari berturut-turut.
  * *Boss Slayer*: Menyelesaikan minimal 1 *Boss / Milestone Quest*.
  * *Level 5 Adventurer*: Mencapai Level 5.

---

## 4. Desain Antarmuka & Tata Letak (Wireframe Teks)

Tampilan dibagi menjadi **Top HUD Bar** di bagian atas dan **3 kolom utama** pada layar desktop (`>= 1024px`). Pada layar tablet (`768px - 1023px`) susunan menyesuaikan menjadi 2 kolom/bertumpuk, dan pada layar ponsel (`< 768px`) seluruh panel bertumpuk secara vertikal dengan navigasi cepat antar panel.

```text
+-----------------------------------------------------------------------------------+
| [AVATAR MINI]  Nama Player (Lv. 4)   [=======XP 240/400=======]   🔥 5d   🪙 120 |
|                                                        [Export] [Import] [Reset]  |
+-----------------------------------------------------------------------------------+
|                           |                            |                          |
|   PANEL KIRI: AVATAR      |   PANEL TENGAH: QUEST      |   PANEL KANAN: JADWAL    |
|                           |                            |                          |
|   +-------------------+   |   [+ Tambah Quest]         |   [+ Tambah Jadwal]      |
|   |                   |   |   Filter: [Semua|Daily|..] |   Hari Ini (Sabtu)       |
|   |   [KARAKTER SVG]  |   |                            |                          |
|   |                   |   |   [ ] Baca Bab 3 Algoritma |   09:00 - 10:30          |
|   +-------------------+   |       Main • +50 XP        |   Kuliah Struktur Data   |
|   Stats Belajar:          |       Due: 2026-12-14      |   [Berlangsung]          |
|   - Quest Selesai: 18     |       [Edit] [Hapus]       |   (Terhubung ke Quest)   |
|   - Fokus Jam: 12.5j      |                            |                          |
|   - Badge: 🏅 3           |   [x] Latihan 5 Soal JS    |   14:00 - 15:30          |
|                           |       Daily • +20 XP       |   Sesi Belajar Mandiri   |
|   [Kustomisasi Avatar]    |                            |   [Akan Datang]          |
+-----------------------------------------------------------------------------------+
```

### Komponen UI Utama
1. **Top HUD Bar:**
   * Menampilkan avatar mini, nama player (dapat diedit), badge **Level**, bilah kemajuan (*progress bar*) XP (`currentXp / xpNext`) dengan animasi transisi CSS, penghitung **Daily Streak** (`🔥`), dan saldo **Koin** (`🪙`).
   * Menyediakan tombol utilitas data: **Export JSON**, **Import JSON**, dan **Reset**.
2. **Avatar Hub (Panel Kiri):**
   * Menampilkan karakter SVG berukuran penuh (`viewBox="0 0 200 200"`).
   * Menampilkan statistik belajar akumulatif (`totalQuestsCompleted`, `totalStudyMinutes` yang dikonversi ke jam, serta ringkasan *badge* yang telah terbuka).
   * Tombol **Kustomisasi Avatar** untuk membuka modal *Wardrobe/Shop*.
3. **Quest Board (Panel Tengah):**
   * Tombol **+ Tambah Quest** (membuka modal atau form input judul, kategori, dan `dueDate`).
   * Tab/pill filter: `Semua`, `Daily`, `Main`, `Boss`, serta filter status (`Aktif` / `Selesai`).
   * Kartu *quest* dengan indikator warna kategori, tombol centang penyelesaian, informasi hadiah (`+XP` & `+Koin`), tenggat waktu, serta aksi **Edit** dan **Hapus**.
4. **Schedule Timeline (Panel Kanan):**
   * Tombol **+ Tambah Jadwal** (input judul, tanggal, jam mulai, jam selesai, tipe kegiatan, dan opsional tautan ke *quest* aktif).
   * Daftar kegiatan terurut kronologis berdasarkan `date` dan `startTime`.
   * Penanda status otomatis berdasarkan waktu saat ini: `Akan Datang`, `Berlangsung`, dan `Selesai`.
   * Jika jadwal berstatus `Selesai` (atau ditandai selesai oleh pengguna), durasi belajar (`endTime - startTime`) dapat ditambahkan ke `totalStudyMinutes`.
5. **Modal & Umpan Balik (*Feedback*):**
   * **Modal Wardrobe / Shop:** Tab kategori (`Latar`, `Pakaian`, `Aksesori`, `Rambut & Kulit`), pratinjau langsung SVG Avatar, tombol **Beli** (jika terkunci dan koin cukup) atau **Pasang** (jika sudah terbuka).
   * **Toast / Banner Notifikasi:** Animasi umpan balik singkat saat memperoleh XP/Koin, membuka *Badge*, atau naik Level (*Level Up!*).

### Panduan Visual (`variables.css`)
* **Tema:** *Dark RPG Slate* dengan kontras tinggi agar nyaman dipakai belajar lama (latar utama gelap keabuan `#0f172a`, kartu `#1e293b`, border halus `#334155`).
* **Warna Aksen:** Emas/Amber untuk Koin & Level (`#f59e0b`), Biru/Cyan untuk XP Bar (`#38bdf8`), Hijau untuk Daily/Selesai (`#10b981`), Ungu untuk Boss Quest (`#a855f7`), dan Oranye Api untuk Streak (`#f97316`).

---

## 5. Skema Struktur Data (`localStorage`)

Seluruh data akun disimpan di `gamified_learning_users_v1`, sesi aktif di `gamified_learning_session_v1`, dan progres tiap pengguna diisolasi pada kunci `gamified_learning_state_v1_<userId>` (atau `gamified_learning_state_v1_guest` untuk mode tamu):

```json
{
  "player": {
    "name": "Petualang Kode",
    "level": 1,
    "currentXp": 40,
    "coins": 50,
    "hp": 100,
    "maxHp": 100,
    "streakDays": 1,
    "lastActiveDate": "2026-12-12",
    "lastPenaltyCheckDate": "2026-12-12",
    "unlockedBadges": ["badge_first_step"],
    "penaltyLog": [],
    "stats": {
      "totalQuestsCompleted": 2,
      "totalStudyMinutes": 90
    }
  },
  "avatar": {
    "skinColor": "#f5cba7",
    "hairStyle": "hair_short",
    "hairColor": "#2c3e50",
    "outfit": "outfit_basic",
    "accessory": "acc_none",
    "background": "bg_forest",
    "unlockedItems": ["outfit_basic", "acc_none", "bg_forest"]
  },
  "quests": [
    {
      "id": "q_1701",
      "title": "Menyelesaikan Modul Dasar HTML & CSS",
      "category": "main",
      "xpReward": 50,
      "coinReward": 25,
      "completed": false,
      "dueDate": "2026-12-14",
      "createdAt": "2026-12-12T08:00:00Z"
    }
  ],
  "schedules": [
    {
      "id": "s_2901",
      "title": "Sesi Praktik Layouting",
      "date": "2026-12-12",
      "startTime": "15:00",
      "endTime": "16:30",
      "type": "study",
      "linkedQuestId": "q_1701",
      "countedInStats": false
    }
  ]
}
```

### Aturan `storage.js` & Validasi Import/Export
* **`loadState()`:** Membaca `gamified_learning_state_v1` dari `localStorage`. Jika kosong atau JSON rusak (*corrupt*), mengembalikan *default state* baru tanpa menghentikan aplikasi.
* **`saveState(state)`:** Menyimpan `JSON.stringify(state)` secara sinkron setiap ada mutasi pada `player`, `avatar`, `quests`, atau `schedules`.
* **`exportState()`:** Mengunduh file `gamified-learning-backup-YYYY-MM-DD.json`.
* **`importState(file)`:** Mem-parsing JSON, memvalidasi keberadaan properti utama (`player`, `avatar`, `quests`, `schedules`), menyinkronkan nilai *fallback* bila ada field minor yang tidak lengkap, lalu menyimpan dan me-render ulang seluruh UI.
* **`resetState()`:** Meminta konfirmasi pengguna sebelum menghapus data dan mengembalikan state awal.

---

## 6. Desain Sistem Avatar Modular (SVG)

Avatar dibangun dalam satu elemen `<svg viewBox="0 0 200 200">` yang tersusun dari lima lapisan `<g>` berurutan dari belakang ke depan:

1. `#layer-bg`: Latar belakang (polos, ruang belajar, perpustakaan, hutan, atau observatorium).
2. `#layer-body`: Bentuk dasar kepala, leher, dan bahu (warna diatur via atribut `fill` sesuai `skinColor`).
3. `#layer-outfit`: Pakaian (kaos pemula, jaket *coder*, jubah peneliti, jubah penyihir ilmu, dll.).
4. `#layer-face`: Mata, ekspresi senyum/fokus, dan gaya rambut (`hairStyle` dengan warna `hairColor`).
5. `#layer-accessory`: Kacamata, *headphone*, topi wisuda, atau mahkota level tinggi.

### Mekanisme Rendering (`avatar.js`)
* Setiap varian item pada masing-masing lapisan dapat direpresentasikan sebagai fragmen SVG terpisah dengan atribut `data-item-id="..."` atau di-render secara deklaratif dari peta templat SVG di `avatar.js`.
* Ketika pengguna memilih warna atau item di modal kustomisasi, JavaScript memperbarui atribut `fill` (untuk warna kulit/rambut) serta mengganti visibilitas/kelas aktif elemen `<g>` terkait, lalu memanggil `saveState()` dan me-render ulang baik Avatar Hub maupun Avatar Mini di Top HUD Bar.

---

## 7. Rencana Implementasi Bertahap (*Milestones*)

| Tahap | Fokus Pengerjaan | Hasil Akhir (*Deliverable*) |
| :--- | :--- | :--- |
| **Milestone 1** | Kerangka HTML, CSS Grid HUD (`variables.css`, `layout.css`, `components.css`), dan modul `config.js` + `storage.js` | Tampilan tata letak 3 kolom dasar & penyimpanan/inisialisasi data awal berjalan di browser. |
| **Milestone 2** | Modul `questManager.js` + sistem XP, Koin, Level-Up, dan *Daily Streak* | User bisa menambah, mengedit, menghapus, memfilter, dan menyelesaikan quest; XP & Koin bertambah; notifikasi *Level Up* muncul. |
| **Milestone 3** | Modul `scheduleManager.js` + integrasi *Quest* & status waktu | User bisa mengatur jadwal harian secara kronologis, melihat status (`Akan Datang`, `Berlangsung`, `Selesai`), dan menautkan jadwal ke quest aktif. |
| **Milestone 4** | Modul `avatar.js` + Modal *Shop/Wardrobe* kosmetik & sistem *Badge* | Avatar SVG berlapis tampil dinamis di HUD & Panel Kiri; item baru bisa dibeli/dipakai memakai koin belajar. |
| **Milestone 5** | Fitur *Export/Import JSON*, *Reset Data*, pemolesan animasi, & uji responsivitas | Aplikasi siap digunakan harian secara stabil di layar desktop, tablet, maupun mobile. |
