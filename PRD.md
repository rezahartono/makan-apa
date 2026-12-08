# Product Requirements Document (PRD): Aplikasi "Makan Apa"

## 1. Ringkasan Produk & Tujuan

**Makan Apa** adalah aplikasi web/mobile interaktif berbasis spinner wheel yang membantu pengguna memutuskan pilihan makanan tanpa *decision fatigue*. Pengguna dapat mengelola beberapa sesi spin terpisah (misalnya: *Sarapan Kerja*, *Makan Siang Kantor*, *Jajanan Malam*, atau *Weekend Kuliner*), menambahkan item makanan secara permanen ke masing-masing sesi, dan menerapkan aturan anti-pengulangan (*cooldown*) harian maupun rentang hari/waktu tertentu. Saat sebuah makanan terpilih, aplikasi menampilkan perayaan visual (konfeti/pita dan kembang api) dengan nama makanan yang menonjol.

---

## 2. Ruang Lingkup & Pengguna Target

* **Pengguna Target:** Individu, pekerja kantoran, mahasiswa, atau keluarga yang rutin menentukan pilihan makan harian dan ingin variasi menu terukur.
* **Platform Target (MVP):** Web responsif (desktop & mobile browser) dengan penyimpanan lokal persisten (`IndexedDB` / `localStorage`), dapat di-package sebagai PWA.

---

## 3. Kebutuhan Fungsional (Functional Requirements)

### 3.1 Manajemen Multi-Sesi & Penamaan Sesi

* Pengguna dapat membuat, mengganti nama (*rename*), menggandakan, dan menghapus **sesi spin** (masing-masing direpresentasikan sebagai halaman/tab/view sesi dengan dataset makanan terpisah).
* Setiap sesi wajib memiliki nama unik/jelas (contoh: *"Makan Siang"*, *"Dinner Santai"*) dan menyimpan daftar makanan serta riwayat spin miliknya secara independen.
* Pengguna dapat berpindah antar-sesi dengan cepat (melalui dropdown/tabs/sidebar) tanpa kehilangan state sesi aktif.

### 3.2 Manajemen Data Makanan per Sesi & Penyimpanan Permanen

* Pengguna dapat **menambah**, **mengedit**, **mengaktifkan/menonaktifkan sementara**, dan **menghapus** item makanan dalam sesi tertentu.
* Atribut minimum item makanan:
* `id` (UUID)
* `sessionId`
* `name` (nama makanan, wajib diisi)
* `note` / `category` (opsional, misal: *Berkuah*, *Pedas*, *Cepat*)
* `isActive` (boolean)
* `createdAt`


* **Penyimpanan Permanen:** Seluruh data sesi, daftar makanan, aturan *cooldown*, dan log histori pemilihan disimpan secara permanen di penyimpanan lokal browser (`IndexedDB` sebagai primary store dengan fallback ke `localStorage` bila diperlukan, atau SQLite/IndexedDB wrapper) agar tetap ada setelah *refresh* atau tutup browser.
* Pengguna dapat melakukan **Export / Import JSON** sebagai backup/restore data lokal.

### 3.3 Mekanisme Spinner Wheel & Penunjuk Panah

* Spinner menampilkan seluruh item makanan yang **eligible** (aktif dan tidak sedang dalam masa *cooldown*) pada sesi tersebut.
* Terdapat **tanda panah penunjuk tetap** (di posisi atas/kanan roda) yang secara akurat menentukan item pemenang saat putaran berhenti.
* Tombol **Spin** memicu animasi rotasi halus dengan perlambatan (*ease-out*) dan sudut berhenti yang dihitung secara acak namun deterministik terhadap segmen pemenang.
* Jika seluruh item dalam sesi sedang terkunci oleh aturan *cooldown*, tombol Spin nonaktif dan menampilkan informasi kapan item terdekat akan tersedia kembali, beserta opsi override/reset *cooldown* darurat jika pengguna benar-benar ingin memutar ulang.

### 3.4 Aturan Anti-Pengulangan (Harian & Rentang Waktu Tertentu)

* **Anti-Duplikat di Hari yang Sama:** Makanan yang sudah terpilih pada tanggal kalender yang sama (mengikuti zona waktu lokal pengguna) **tidak dapat terpilih lagi** pada hari tersebut di sesi yang sama (atau opsi toggle global/per-sesi).
* **Anti-Duplikat dalam Rentang Waktu Tertentu (Configurable Cooldown):**
* Pengguna dapat mengatur rentang waktu larangan terpilih ulang per sesi atau secara global, misalnya dalam **satuan hari** (contoh: *tidak boleh muncul lagi selama 3 hari*, *7 hari*) dan/atau **rentang jam/menit** (contoh: *cooldown 48 jam* atau *12 jam*).
* Sistem mencatat timestamp setiap kali makanan terpilih (`lastPickedAt` dan riwayat `pickHistory`) untuk mengevaluasi kelayakan item secara otomatis.
* Item yang sedang dalam masa *cooldown* ditandai secara visual di daftar makanan (misal: badge *"Tersedia lagi dalam 2 hari"* atau ikon gembok) agar pengguna transparan mengenai alasan item tidak ikut diundi.



### 3.5 Popup Perayaan Hasil Spin

* Begitu jarum/panah berhenti pada makanan terpilih, muncul **modal/popup perayaan**.
* Menampilkan **judul nama makanan dengan ukuran font besar dan mencolok**, disertai metadata opsional (nama sesi, catatan/kategori).
* Memicu **animasi perayaan** berupa **tembakan pita-pita kecil (confetti)** dan/atau **efek kembang api** di layar (dapat dirender menggunakan Canvas/CSS animation, dengan opsi *mute* suara/efek bila pengguna memilih mode hemat animasi).
* Aksi pada popup:
* **Simpan & Tutup** (pemilihan sudah tercatat otomatis saat spin selesai)
* **Spin Lagi** (menutup popup dan memicu putaran baru dengan item yang tersisa)
* **Batalkan Pilihan Ini** (opsional: menghapus catatan spin barusan bila pengguna tidak jadi makan item tersebut).



---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)

* **Performa & Animasi:** Animasi spin dan efek konfeti/kembang api berjalan mulus di kisaran **60 fps** pada perangkat modern tanpa *jank* berlebih.
* **Responsivitas:** Tata letak roda spin, daftar makanan, dan kontrol sesi nyaman digunakan di layar ponsel maupun desktop.
* **Keandalan Data Lokal:** Menangani error kuota penyimpanan browser dengan pesan yang jelas dan menyediakan fitur export JSON.
* **Aksesibilitas:** Mendukung *reduced motion* (`prefers-reduced-motion`) untuk mengurangi intensitas animasi kembang api/konfeti bagi pengguna yang sensitif terhadap gerakan cepat.

---

## 5. Alur Pengguna Utama (User Flows)

1. **Membuat Sesi & Menambah Makanan:** Buka aplikasi → Buat sesi baru (misal *"Makan Siang"*) → Tambah daftar makanan (*Nasi Goreng*, *Mie Ayam*, *Sate Ayam*, *Gado-Gado*, *Soto*) → Data otomatis tersimpan ke storage lokal.
2. **Mengatur Rentang Waktu Larangan:** Buka pengaturan sesi → Set *"Tidak berulang di hari yang sama"* (aktif) dan *"Rentang jeda"* (misal `3 hari` atau `72 jam`).
3. **Melakukan Spin & Perayaan:** Klik **Spin** → Roda berputar dan melambat hingga tanda panah menunjuk satu makanan → Riwayat spin tersimpan → Popup perayaan muncul dengan nama makanan besar + efek kembang api/pita → Pengguna menutup popup atau melakukan spin berikutnya.

---

## 6. Model Data (Draft Skema Lokal)

```json
{
  "sessions": [
    {
      "id": "ses_lunch_01",
      "name": "Makan Siang",
      "cooldownDays": 3,
      "cooldownHours": 0,
      "preventSameDay": true,
      "createdAt": "2026-12-08T10:00:00.000Z"
    }
  ],
  "foods": [
    {
      "id": "food_01",
      "sessionId": "ses_lunch_01",
      "name": "Nasi Goreng Kambing",
      "category": "Berat",
      "isActive": true,
      "lastPickedAt": "2026-12-08T12:15:00.000Z"
    }
  ],
  "pickLogs": [
    {
      "id": "log_01",
      "sessionId": "ses_lunch_01",
      "foodId": "food_01",
      "foodNameSnapshot": "Nasi Goreng Kambing",
      "pickedAt": "2026-12-08T12:15:00.000Z"
    }
  ]
}

```

---

## 7. Prioritas Rilis (MVP vs. Fase Berikutnya)

* **MVP (v1.0):** Multi-sesi dengan nama kustom, CRUD makanan persisten di storage lokal, spinner dengan penunjuk panah akurat, aturan anti-ulang hari yang sama + rentang waktu (hari/jam), serta popup perayaan dengan efek pita/kembang api.
* **v1.1+:** Bobot probabilitas (*weight*) per makanan, filter kategori sebelum spin (misal hanya *Berkuah*), riwayat kalender bulanan, dan sinkronisasi cloud opsional.