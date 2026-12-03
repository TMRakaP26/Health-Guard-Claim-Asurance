# HealthGuard — arah biru klinis

Pengguna menyetujui arah baru: putih, biru navy, tabel tegas, dan tampilan layanan kesehatan. Perubahan ini melanjutkan fitur pada PLAN-PROGRESS-2026-11-28.md.

## Arah

- Produk: portal klaim kesehatan untuk klien, analis, dan administrator.
- Karakter: tenang, teliti, dapat dipercaya.
- Dunia: berkas pelayanan kesehatan; permukaan putih, teks navy, aksen biru klinis.
- Fokus: status klaim dan nominal persetujuan dari data aplikasi.
- Ciri khas: garis tahapan pengajuan yang diteruskan pada histori klaim.

## Audit

- Spasi kontrol/panel tidak konsisten; tombol bersebelahan dapat menempel (`index.css`).
- Menu tidak menunjukkan halaman aktif (`Shell.tsx`).
- Logo berbobot 800 dan eyebrow uppercase terlalu dominan (`index.css`, `ClaimList.tsx`).
- Semua status memakai badge hijau identik (`ClaimList.tsx`, `ClaimDetail.tsx`).
- Nominal belum rata kanan dan angka belum tabular (`ClaimList.tsx`, `Admin.tsx`).
- Emoji bendera bergantung pada rendering sistem (`Shell.tsx`).
- Judul/login action berupa sapaan, bukan konteks/tindakan (`AuthPage.tsx`).
- Overlay hijau pada ilustrasi login tidak cocok dengan arah baru (`index.css`).

## Urutan implementasi

- [x] 1. Spasi: grid 4 px, kontrol 44 px, padding panel 24 px, navigasi desktop 36 px.
- [x] 2. Warna: token permukaan netral, teks navy, satu aksen biru, status semantik.
- [x] 3. Ikon: hapus bendera dekoratif, pertahankan tanda medis sederhana.
- [x] 4. Copy: konteks login dan tindakan jelas, label tanpa uppercase dekoratif.
- [x] 5. Tipografi: satu keluarga sistem, bobot 400–600, angka tabular.
- [x] 6. Layout: sidebar 256 px, konten fluid, mobile sesuai urutan baca.
- [x] 7. Detail: navigasi aktif, tabel/nominal/status, focus ring, radius konsisten.
- [x] 8. Visual: ilustrasi kesehatan yang sudah ada ditampilkan tanpa overlay; data aplikasi menjadi fokus portal.
- [x] 9. Motion: transisi warna singkat, reduced-motion, tanpa animasi dekoratif.
- [x] Verifikasi: typecheck, lint, tes komponen, build, browser/axe dan screenshot desktop/mobile.

## Kredit

Metode audit dan sembilan pass mengikuti **unslop**, dibuat oleh Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), [repository sumber](https://github.com/heydamir/unslop), berlisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Implementasi memakai komponen React HealthGuard; tidak ada gambar baru yang dihasilkan atau prompt gambar baru.

## Catatan implementasi

Spasi memakai langkah 4 px; tombol dan input minimum 44 px. Sidebar desktop selebar 256 px dengan baris navigasi 36 px, sedangkan menu ponsel memakai minimum 44 px. Panel memakai padding 24 px di desktop dan 16 px di ponsel.

Warna utama adalah putih, teks navy #142c49, dan aksen biru #215fbd. Warna hijau/merah/amber hanya menjelaskan status. Emoji bendera diganti label ID/EN; tanda medis sederhana mendampingi nama HealthGuard.

Judul login menjadi konteks pengajuan klaim, dengan tombol Masuk/Sign in. Tipografi memakai Segoe UI/Arial dengan bobot 400, 500, dan 600. Kolom nominal rata kanan dan menggunakan angka tabular.

Layout portal tetap fluid dan tabel dapat digulir pada layar kecil. Navigasi aktif mengenali query scope antrean analis secara terpisah. Tahapan formulir dan histori memakai garis proses yang konsisten, dengan focus ring untuk keyboard.

Ilustrasi kesehatan bawaan digunakan kembali tanpa overlay hijau. Tidak ada gambar atau prompt baru. Transisi hanya pada warna, latar, dan border selama 140 ms; preferensi reduced-motion dihormati.

## Hasil verifikasi

- Typecheck, ESLint, dan build produksi: lulus.
- Vitest: 49/49 lulus, termasuk tiga regresi navigasi antrean analis.
- Browser Edge: 9/10 lulus pada suite penuh; satu tes pergantian akun mengalami race karena membuka login sebelum logout selesai. Tes diperbaiki dengan menunggu heading login, kemudian skenario undangan/profil/panduan tersebut lulus pada run terarah (1/1, 44,9 detik). Seluruh 10 skenario terverifikasi melalui dua run ini.
- Pemeriksaan axe, navigasi keyboard, alur klaim, pemulihan upload, dan responsivitas pada suite browser lulus.
- Screenshot login desktop, admin 1440 px, dan formulir 360 px ditinjau. Tidak ditemukan kebutuhan revisi visual tambahan.
- git diff --check: lulus.

## Peninjauan lanjutan dengan unslop

Mode: **polish**. Arah biru klinis yang sudah disetujui tetap berlaku: portal klaim untuk klien/analis/admin; tenang dan teliti; berkas layanan kesehatan dengan putih dan navy; status serta nominal menjadi fokus; garis tahapan menjadi penanda proses. Audit tidak menunjukkan kebutuhan untuk mengganti palet, font, atau ilustrasi.

### Temuan dari browser

- Login 390 × 844 px: bagian bawah tombol Masuk berada di y=866 px, melewati layar pertama. Ilustrasi 200 px dan margin teks mendorong formulir ke bawah.
- Filter klaim desktop: bagian bawah tombol reset 16 px lebih rendah daripada kelima input. Margin `.field` dan label pencarian dua baris membuat kelompok kontrol tidak sejajar.
- Daftar klaim ponsel: tiga kartu ringkasan dan filter yang renggang membuat tabel turun jauh. Kelompok tanggal dapat disusun berdampingan tanpa mengubah urutan input.
- Tabel ponsel: ID klaim terpotong menjadi tiga baris dan nama rumah sakit menjadi beberapa baris pendek. Area gulir belum memiliki petunjuk atau target fokus keyboard yang eksplisit.
- Label bahasa pada login selalu berbahasa Inggris, sedangkan halaman memakai bahasa Indonesia. Tautan bantuan login belum memiliki tinggi target sentuh yang sama dengan kontrol lain.

### Sembilan tahap

| Tahap | Hasil |
| --- | --- |
| 1. Spasi | Margin bawah pada field filter dihapus; grid memakai jarak 16 px. Margin paragraf pengantar login dibuat eksplisit agar tidak bertumpuk. |
| 2. Warna | Palet biru klinis dan warna status dipertahankan; tidak menambah warna dekoratif. |
| 3. Ikon | Penanda medis dan label ID/EN tetap; tidak menambah ikon tanpa fungsi. |
| 4. Copy | Label pencarian menjadi “Cari klaim”; cakupan pencarian ada di placeholder. Label bahasa mengikuti locale. Ada petunjuk geser tabel. |
| 5. Tipografi | Label filter 14 px, angka ringkasan ponsel 18 px. ID dan tanggal tetap satu baris dengan angka tabular. Judul formulir login menjadi satu-satunya h1. |
| 6. Layout | Pengantar login ponsel menempatkan ilustrasi 96 px di samping deskripsi. Ringkasan klaim ponsel menjadi tiga baris dalam satu panel; tanggal filter berdampingan. Urutan bagian dan fungsi tetap. |
| 7. Detail | Tabel mempunyai lebar minimum 1000 px agar kolom terbaca, region berlabel yang dapat difokuskan, dan focus ring. Tautan login mempunyai target sentuh minimum 44 px. |
| 8. Visual | Ilustrasi yang sudah ada dipakai kembali. Screenshot menggunakan data fiktif di database E2E terpisah; tidak menambah data contoh ke aplikasi. Tidak ada prompt/gambar baru. |
| 9. Motion | Transisi warna 140 ms dan dukungan reduced-motion dipertahankan; tidak ada animasi baru. |

- [x] Audit browser dan implementasi polish sesuai arah yang sudah disetujui.
- [x] Verifikasi akhir: typecheck, lint, tes komponen, build, browser/axe, dan perbandingan screenshot.

Verifikasi selesai pada 29 November 2026 (Asia/Jakarta): typecheck, ESLint, 50/50 tes Vitest, build produksi, dan `git diff --check` lulus. Pemeriksaan browser terarah dijelaskan di bawah; suite E2E penuh tidak diulang untuk polish ini. Server dan database pratinjau sementara sudah dihentikan.

### Hasil pemeriksaan browser lanjutan

- Login ponsel 390 × 844 px: bagian bawah tombol Masuk bergeser dari y=866 ke y=673 px; seluruh tindakan login terlihat tanpa gulir.
- Filter desktop 1440 px: keenam kontrol mempunyai baseline bawah yang sama, y=483 px (sebelumnya input y=511 dan reset y=527).
- Login desktop/ponsel serta klaim pada lebar 1440, 1024, dan 390 px: tidak ada overflow halaman dan tidak ada pelanggaran axe pada lima pemeriksaan tersebut.
- Tabel dapat digeser dengan tombol panah setelah difokuskan; pencarian, reset filter, dan pergantian bahasa tetap bekerja.
- Dua putaran screenshot selesai: sebelum dan sesudah. Hasil disimpan lokal di `artifacts/unslop-review/before/` dan `artifacts/unslop-review/after/` (diabaikan Git).
