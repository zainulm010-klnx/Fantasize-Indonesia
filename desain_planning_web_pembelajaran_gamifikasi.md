# Desain & Perencanaan Sistem: Gamified Learning Web (Client-Side)

Dokumen ini merupakan cetak biru (*blueprint*) untuk membangun aplikasi web pembelajaran bergaya *role-playing game* (RPG) ringan menggunakan **HTML5, CSS3, dan Vanilla JavaScript** tanpa ketergantungan pada *server backend* atau basis data eksternal.

---

## 1. Visi & Tujuan Produk
Mengubah pengalaman manajemen jadwal belajar dan penyelesaian tugas menjadi aktivitas yang interaktif dan memotivasi melalui mekanika permainan (XP, Level, *Streak*, dan Kustomisasi Avatar), sambil menjaga kejelasan struktur jadwal kegiatan dan pelacakan progres belajar.

---

## 2. Arsitektur Teknis (Pure HTML/CSS/JS)

Aplikasi berjalan sepenuhnya di sisi klien (*browser*) dengan memanfaatkan API bawaan peramban:
* **Antarmuka (UI):** HTML5 semantik + CSS Grid/Flexbox dengan pendekatan desain ala *Game HUD (Heads-Up Display)*.
* **Logika & State Management:** Vanilla JavaScript (ES6+) yang mengelola satu objek terpusat (`AppState`).
* **Persistensi Data:** `window.localStorage` untuk menyimpan seluruh data pengguna secara otomatis dalam format string JSON.
* **Portabilitas Data:** Fitur **Export JSON** dan **Import JSON** agar pengguna dapat mencadangkan atau memindahkan progres belajar antar perangkat.
* **Sistem Avatar:** SVG Modular berlapis (*layered SVG*) yang bagian-bagiannya dimanipulasi secara dinamis lewat DOM JavaScript.

### Struktur Direktori Proyek
```text
gamified-learning/
├── index.html              # Dokumen utama (HUD, Panel Jadwal, Quest Board, Modal Avatar)
├── css/
│   ├── variables.css       # Palet warna tema game, tipografi, ukuran spacing
│   ├── layout.css          # Struktur grid responsif (Desktop & Mobile)
│   └── components.css      # Styling kartu quest, progress bar XP, timeline jadwal, avatar
├── js/
│   ├── config.js           # Konstanta game (rumus XP, daftar item avatar, badge)
│   ├── storage.js          # Fungsi save, load, reset, export, dan import localStorage
│   ├── avatar.js           # Renderer & logika kustomisasi karakter SVG
│   ├── questManager.js     # Logika tambah, selesaikan, hapus task & kalkulasi XP/Level
│   ├── scheduleManager.js  # Logika manajemen jadwal kegiatan harian/mingguan
│   └── main.js             # Entry point, event binding, dan sinkronisasi render UI
└── desain.md               # Dokumen perencanaan ini
```

---

## 3. Mekanika Gamifikasi (*Core Game Loop*)

1. **Perencanaan (Schedule & Quest Setup):** Pengguna memasukkan jadwal belajar/kelas serta daftar tugas perkembangan (*quest*).
2. **Eksekusi (Action):** Pengguna menjalankan kegiatan sesuai jadwal dan menandai *quest* yang telah selesai.
3. **Hadiah (Reward):**
   * Menyelesaikan *quest* memberikan poin **XP** dan **Koin** sesuai tingkat kesulitan.
   * Akumulasi XP menaikkan **Level Player**.
   * Menyelesaikan minimal 1 *quest* per hari mempertahankan/menambah **Daily Streak**.
4. **Kustomisasi & Progres (Progression):** Koin atau pencapaian level membuka item kosmetik baru (topi, pakaian, aksesori, latar belakang) untuk dipasang pada **Avatar**.

### Formula Sistem Level & Hadiah
* **Kebutuhan XP per Level:**
  $$\text{XP}_{\text{next}} = \text{Level} \times 100$$
  *(Contoh: Level 1 ke 2 butuh 100 XP, Level 2 ke 3 butuh 200 XP).*
* **Kategori & Nilai Quest:**
  * `Daily Quest` (Target harian singkat): **+20 XP**, **+10 Koin**
  * `Main Quest` (Materi inti / tugas mingguan): **+50 XP**, **+25 Koin**
  * `Boss / Milestone` (Ujian / proyek besar): **+150 XP**, **+80 Koin**

---

## 4. Desain Antarmuka & Tata Letak (Wireframe Teks)

Tampilan dibagi menjadi tiga kolom utama pada layar desktop (dan bertumpuk secara vertikal pada layar ponsel):

```text
+-----------------------------------------------------------------------------------+
| [AVATAR MINI]  Nama Player (Lv. 4)   [=======XP 240/400=======]   🔥 5d   🪙 120 |
+-----------------------------------------------------------------------------------+
|                           |                            |                          |
|   PANEL KIRI: AVATAR      |   PANEL TENGAH: QUEST      |   PANEL KANAN: JADWAL    |
|                           |                            |                          |
|   +-------------------+   |   [+ Tambah Quest]         |   [+ Tambah Jadwal]      |
|   |                   |   |   Filter: [Semua|Daily|..] |   Hari Ini (Sabtu)       |
|   |   [KARAKTER SVG]  |   |                            |                          |
|   |                   |   |   [ ] Baca Bab 3 Algortima |   09:00 - 10:30          |
|   +-------------------+   |       Main • +50 XP        |   Kuliah Struktur Data   |
|   Stats Belajar:          |                            |   (Terhubung ke Quest)   |
|   - Quest Selesai: 18     |   [x] Latihan 5 Soal JS    |                          |
|   - Fokus Jam: 12.5j      |       Daily • +20 XP       |   14:00 - 15:30          |
|                           |                            |   Sesi Belajar Mandiri   |
|   [Kustomisasi Avatar]    |                            |                          |
+-----------------------------------------------------------------------------------+
```

### Komponen UI Utama
1. **Top HUD Bar:** Menampilkan ringkasan status karakter secara real-time, bilah kemajuan (*progress bar*) XP dengan animasi transisi CSS, penghitung *streak* harian, dan saldo koin.
2. **Avatar Hub (Panel Kiri):** Menampilkan karakter SVG berukuran penuh, statistik belajar akumulatif, serta tombol membuka modal *Wardrobe/Shop* untuk mengganti penampilan karakter.
3. **Quest Board (Panel Tengah):** Daftar tugas perkembangan dengan indikator kategori warna, tombol centang penyelesaian, dan tombol hapus/edit.
4. **Schedule Timeline (Panel Kanan):** Daftar kegiatan berurutan berdasarkan waktu (*chronological*) dengan penanda status (`Akan Datang`, `Berlangsung`, `Selesai`) dan opsi menautkan jadwal ke *quest* tertentu.

---

## 5. Skema Struktur Data (`localStorage`)

Seluruh data aplikasi disimpan di bawah satu kunci `localStorage` bernama `gamified_learning_state_v1`:

```json
{
  "player": {
    "name": "Petualang Kode",
    "level": 1,
    "currentXp": 40,
    "coins": 50,
    "streakDays": 1,
    "lastActiveDate": "2026-12-12",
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
      "linkedQuestId": "q_1701"
    }
  ]
}
```

---

## 6. Desain Sistem Avatar Modular (SVG)

Avatar dibangun dalam satu elemen `<svg viewBox="0 0 200 200">` yang tersusun dari beberapa lapisan `<g>` berurutan dari belakang ke depan:
1. `#layer-bg`: Latar belakang (polos, ruang belajar, perpustakaan, atau hutan).
2. `#layer-body`: Bentuk dasar kepala, leher, dan bahu (warna diatur via atribut `fill` sesuai `skinColor`).
3. `#layer-outfit`: Pakaian (kaos pemula, jaket *coder*, jubah penyihir ilmu, dll.).
4. `#layer-face`: Mata, ekspresi senyum/fokus, dan gaya rambut.
5. `#layer-accessory`: Kacamata, *headphone*, topi wisuda, atau mahkota level tinggi.

Ketika pengguna memilih item di modal kustomisasi, JavaScript cukup mengubah kelas CSS/visibilitas elemen `<g>` terkait dan memperbarui objek `avatar` di `localStorage`.

---

## 7. Rencana Implementasi Bertahap (*Milestones*)

| Tahap | Fokus Pengerjaan | Hasil Akhir (*Deliverable*) |
| :--- | :--- | :--- |
| **Milestone 1** | Kerangka HTML, CSS Grid HUD, dan modul `storage.js` | Tampilan tata letak dasar & penyimpanan data awal berjalan di browser. |
| **Milestone 2** | Modul `questManager.js` + sistem XP, Koin, dan Level-Up | User bisa menambah/menyelesaikan tugas, XP bertambah, dan notifikasi *Level Up* muncul. |
| **Milestone 3** | Modul `scheduleManager.js` + integrasi *Quest* | User bisa mengatur jadwal harian dan menghubungkannya dengan tugas aktif. |
| **Milestone 4** | Modul `avatar.js` + *Shop/Wardrobe* kosmetik | Avatar SVG tampil dinamis dan item baru bisa dibeli/dipakai memakai koin belajar. |
| **Milestone 5** | Fitur *Export/Import JSON*, *Streak* harian, & uji responsivitas | Aplikasi siap digunakan harian secara stabil di desktop maupun mobile. |