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

- [ ] 1. Spasi: grid 4 px, kontrol 44 px, padding panel 24 px, navigasi desktop 36 px.
- [ ] 2. Warna: token permukaan netral, teks navy, satu aksen biru, status semantik.
- [ ] 3. Ikon: hapus bendera dekoratif, pertahankan tanda medis sederhana.
- [ ] 4. Copy: konteks login dan tindakan jelas, label tanpa uppercase dekoratif.
- [ ] 5. Tipografi: satu keluarga sistem, bobot 400–600, angka tabular.
- [ ] 6. Layout: sidebar 256 px, konten fluid, mobile sesuai urutan baca.
- [ ] 7. Detail: navigasi aktif, tabel/nominal/status, focus ring, radius konsisten.
- [ ] 8. Visual: ilustrasi kesehatan yang sudah ada ditampilkan tanpa overlay; data aplikasi menjadi fokus portal.
- [ ] 9. Motion: transisi warna singkat, reduced-motion, tanpa animasi dekoratif.
- [ ] Verifikasi: typecheck, lint, tes komponen, build, browser/axe dan screenshot desktop/mobile.

## Kredit

Metode audit dan sembilan pass mengikuti **unslop**, dibuat oleh Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), [repository sumber](https://github.com/heydamir/unslop), berlisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Implementasi memakai komponen React HealthGuard; tidak ada gambar baru yang dihasilkan atau prompt gambar baru.
