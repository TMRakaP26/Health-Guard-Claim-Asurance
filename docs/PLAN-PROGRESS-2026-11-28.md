# Progres penyempurnaan HealthGuard — 28 November 2026

Daftar ini melacak permintaan pengguna pada sesi ini. **10/10 pekerjaan selesai**, termasuk implementasi, dokumentasi, dan pemeriksaan otomatis. Ini adalah status kode dan pengujian lokal, bukan klaim deployment produksi.

- [x] Autofill tanggal lahir dari profil tanpa menimpa data pasien yang sudah diedit/draf/klaim lama.
- [x] Pilihan jenis layanan dan penyakit dengan input manual tetap tersedia.
- [x] Preview gambar dan PDF pada detail klaim.
- [x] Popup notifikasi baru dengan tautan ke klaim.
- [x] Format rupiah pada nominal persetujuan parsial.
- [x] Hapus BPJS dari form profil; ID Client/Analyst/User sesuai peran, abu-abu dan tidak dapat diedit.
- [x] Panduan klien dan analis yang lebih mendalam; sembunyikan panduan admin.
- [x] Admin dapat mengundang klien dan analis melalui tautan sekali pakai.
- [x] Hapus kolom 2FA/pemulihan dari form login utama; dialog lanjutan hanya untuk akun dengan 2FA aktif.
- [x] Pengujian regresi dan pembaruan dokumentasi.

## Keputusan implementasi

- BPJS lama di database dipertahankan untuk kompatibilitas data historis, tidak ditampilkan sebagai input profil.
- ID akun berasal dari server dan tidak dapat diubah melalui profil.
- Tanggal lahir mengikuti profil jika tersedia; pengguna tetap dapat mengoreksi untuk pasien lain.
- Undangan lama tetap menghasilkan analis; peran klien harus dipilih oleh admin dan disimpan bersama undangan.
- Menghapus kolom 2FA dari login tidak menonaktifkan perlindungan akun yang sudah mengaktifkannya.

## Hasil pemeriksaan

- Backend SQLite: 171 lulus, 2 dilewati (khusus database), 886 asersi.
- Setelah penambahan validasi email undangan berbentuk array: tes terarah `PortalUpdatesTest` kembali lulus, 4 tes/28 asersi.
- Pint pada file PHP yang berubah: lulus.
- Frontend: 46 tes Vitest dan 5 tes keamanan cookie lulus; typecheck, ESLint, dan build produksi lulus.
- Browser E2E: **10/10 lulus, 4,6 menit**, menggunakan `PLAYWRIGHT_CHANNEL=msedge` (Microsoft Edge). Run awal tidak dapat meluncurkan Chromium bawaan Playwright karena executable belum terpasang; hasil kelulusan berasal dari run Edge setelah pembaruan selector tombol preview.
- Screenshot profil dan panduan pada lebar 390 px ditinjau; pengecekan axe/responsif/keyboard termasuk dalam suite browser.
- `git diff --check`: lulus.

## Berkas utama

- `Health_Guard-frontend/src/app/portal/ClaimForm.tsx`: autofill dan pilihan layanan/penyakit.
- `Health_Guard-frontend/src/app/portal/ClaimDetail.tsx`: preview privat dan nominal persetujuan parsial.
- `Health_Guard-frontend/src/app/portal/Profile.tsx`, `Guide.tsx`, `Shell.tsx`: identitas peran, panduan, popup, navigasi.
- `Health_Guard-frontend/src/app/portal/Admin.tsx`, `AuthPage.tsx`: undangan dan login.
- `Health_Guard-backend/app/Http/Controllers/AdminController.php`: undangan klien/analis dan penerimaan aman.
- `Health_Guard-backend/app/Http/Resources/UserResource.php`: ID sesuai peran.
- `Health_Guard-backend/database/migrations/2026_11_28_000000_add_role_to_analyst_invitations.php`: migrasi kompatibel undangan lama.
- `docs/TEST-COVERAGE.md`: peta tes regresi.

## Penerapan

- Jalankan `php artisan migrate` di backend saat menerapkan versi ini agar kolom peran undangan tersedia. Undangan yang sudah ada tetap berperan analis.
- Build ulang frontend/container agar UI terbaru tersaji.
- Pengujian sesi ini menggunakan database SQLite dan storage sementara, bukan database operasional.

## Pembaruan tampilan: biru klinis

- [x] Arah visual putih, navy, dan biru sesuai pilihan pengguna.
- [x] Sembilan tahap unslop: spasi, warna, ikon, copy, tipografi, layout, detail, visual, motion.
- [x] Navigasi aktif, status semantik, nominal rata kanan, login dan tampilan ponsel diperbarui.
- [x] Typecheck, lint, 49 tes komponen, build, dan seluruh 10 skenario browser terverifikasi (9 pada run penuh, 1 pada run ulang setelah perbaikan sinkronisasi tes logout).

Rincian audit, perubahan, kredit skill, dan hasil pengujian: [UNSLOP-CLINICAL-BLUE.md](UNSLOP-CLINICAL-BLUE.md).

## Polish unslop lanjutan — 29 November 2026

- [x] Audit browser dengan arah biru klinis yang sudah disetujui.
- [x] Login ponsel dipadatkan sehingga tombol Masuk terlihat di layar pertama 390 × 844 px.
- [x] Label pencarian diperjelas dan kontrol filter desktop disejajarkan.
- [x] Ringkasan klaim ponsel dipadatkan; tanggal filter disusun berdampingan.
- [x] Lebar kolom tabel dijaga agar ID tetap terbaca; area gulir memiliki petunjuk dan akses keyboard.
- [x] Label bahasa login mengikuti locale dan tautan bantuan memiliki tinggi target sentuh 44 px.
- [x] Typecheck, lint, 50 tes komponen, dan build produksi lulus.
- [x] Lima pemeriksaan browser/axe tanpa pelanggaran atau overflow halaman; pencarian, reset, pergantian bahasa, dan gulir keyboard berfungsi. Screenshot sebelum/sesudah ditinjau.

Audit, sembilan tahap, dan angka hasil pengukuran tersedia dalam [catatan unslop](UNSLOP-CLINICAL-BLUE.md#peninjauan-lanjutan-dengan-unslop).
