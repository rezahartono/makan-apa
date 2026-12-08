# Makan Apa

Aplikasi web responsif untuk membantu memilih menu dengan roda putar. Data sesi, makanan, dan riwayat disimpan di IndexedDB pada browser melalui RxDB; tidak ada akun atau sinkronisasi cloud.

## Menjalankan aplikasi

```sh
npm install
npm run dev
```

Setiap sesi baru langsung berisi lima contoh makanan yang bisa diedit atau dihapus.

Perintah lain:

```sh
npm run lint
npm test
npm run build
```

## Fitur

- Buat, ubah nama, gandakan, dan hapus sesi pilihan makan.
- Tambah/edit/nonaktifkan/hapus makanan, atur kategori dan bobot undian.
- Filter kategori untuk menentukan makanan yang masuk roda.
- Atur cooldown dalam hari/jam dan cegah makanan terpilih dua kali di hari lokal yang sama.
- Putar roda berbobot, lihat hasil perayaan, putar ulang, atau batalkan pilihan terakhir.
- Lihat riwayat pilihan dalam kalender bulanan.
- Ekspor atau pulihkan sesi, makanan, dan riwayat melalui file JSON.

Sesi awal “Makan Siang” berisi beberapa contoh makanan. Sesi baru mengaktifkan pencegahan pilihan berulang di hari yang sama secara default. Jika cooldown hari dan jam diatur bersamaan, cooldown terpanjang yang dipakai. Ketika semua makanan aktif sedang terkunci, pengguna dapat mengabaikan cooldown untuk satu putaran; hasilnya tetap masuk riwayat.

## Teknologi

- React 19.3.0 dan Vite
- Tailwind CSS v4 melalui plugin Vite
- Zustand untuk sesi aktif
- React Hook Form + Zod untuk validasi formulir dan file backup
- TanStack Query untuk pemuatan dan invalidasi data
- RxDB dengan Dexie storage untuk persistensi IndexedDB lokal
