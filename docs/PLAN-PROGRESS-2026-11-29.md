# HealthGuard — progres perubahan 29 November 2026

## Permintaan dan implementasi

- [x] Admin dapat membuat, membaca, mengedit, mengaktifkan/nonaktifkan, dan menghapus akun klien/analis. Endpoint tetap khusus admin; klien dan analis tidak memperoleh akses CRUD.
- [x] Foto/PDF tampil langsung pada detail klaim, termasuk lampiran chat. Preview memakai unduhan terautentikasi dan blob lokal, tanpa menaruh token di URL.
- [x] Foto/PDF langsung dipratinjau setelah dipilih, baik pada formulir pengajuan maupun upload tambahan di detail klaim. Blob dibersihkan saat file diganti atau komponen ditutup; DOC/DOCX tetap dapat diunduh.
- [x] Tombol mode gelap di login dan portal. Preferensi tersimpan di browser, mengikuti preferensi sistem jika belum dipilih, dan tersinkron antartab. Form, tabel, status, dialog, dan notifikasi toast mengikuti tema.
- [x] Membuka halaman Notifikasi otomatis menandai semua notifikasi milik pengguna sebagai dibaca. Badge diperbarui; kegagalan ditampilkan dengan pilihan coba lagi.
- [x] Jenis layanan menjadi select wajib, dengan pilihan katalog aktif dan daftar layanan bawaan. Input manual dihapus. Jenis layanan lama yang tidak tersedia meminta pengguna memilih ulang saat mengedit.
- [x] Rumah sakit dan penyakit memakai dropdown yang menyaring saran sesuai ketikan. Mendukung klik, tombol panah, Enter, Escape, dan nilai manual jika tidak ada saran yang cocok.
- [x] Panduan klien/analis diperbarui sesuai preview inline, pilihan layanan, dan notifikasi otomatis.
- [x] README utama diperluas dengan alur seluruh peran, fungsionalitas, stakeholder, tools, use case diagram, class diagram, dua sequence diagram, object diagram, dan deployment diagram. README frontend/backend serta kontrak API diselaraskan.
- [x] Validasi tanggal klaim mengikuti hari Asia/Jakarta, termasuk ketika tanggal UTC masih sehari sebelumnya.
- [x] Tombol lanjut menunggu katalog selesai dimuat agar layanan pada klaim revisi tidak dianggap kosong saat request masih berjalan.

## Aturan pengelolaan akun

- Form akun memuat nama, email, peran klien/analis, status aktif, telepon, tanggal lahir, alamat, dan password beserta konfirmasinya. Password kosong pada edit mempertahankan password lama.
- Perubahan email, peran, password, atau penonaktifan mencabut sesi akun tersebut. Perubahan email menghapus status verifikasi email sebelumnya.
- Akun administrator tidak dapat diedit/dihapus melalui CRUD ini dan tidak dapat dibuat melalui parameter peran.
- Penghapusan langsung berlaku untuk akun tanpa riwayat klaim/penugasan. Akun yang sudah terkait klaim tetap dapat dinonaktifkan; penghapusan data mengikuti alur permintaan penghapusan/kebijakan retensi yang telah tersedia. Riwayat tidak dihapus melalui cascade dari tombol akun.
- Peran akun yang telah memiliki klaim/penugasan tidak dapat diubah, agar akses terhadap riwayat tetap konsisten.

## Verifikasi

- [x] Typecheck dan ESLint pada implementasi awal lulus.
- [x] Vitest: 55/55 tes lulus, termasuk tema, saran dropdown, preview, dan notifikasi otomatis.
- [x] Backend `AdminAccountsTest`: 6 tes/64 asersi lulus untuk dua peran, validasi, penolakan non-admin, pencabutan sesi, dan perlindungan riwayat.
- [x] Regresi batas tanggal Jakarta/UTC: 1 tes/5 asersi lulus.
- [x] Tes frontend terdampak setelah perbaikan pemuatan katalog: 14/14 lulus, termasuk satu regresi baru untuk katalog yang terlambat.
- [x] Typecheck, ESLint, dan build produksi terakhir lulus; format PHP diperbaiki dengan Pint.
- [x] Struktur fence Markdown, tautan lokal README, relasi model/migrasi, dan endpoint diagram diperiksa. Rendering Mermaid belum diuji dengan renderer terpisah.
- [x] Seluruh 12 skenario browser telah lulus melalui rangkaian pengujian dan pengulangan terarah: 7 lulus pada run awal, 3 setelah perbaikan tanggal, lalu 2 setelah perbaikan pemuatan katalog dan interaksi keyboard. Run terakhir 2/2 lulus. Termasuk dua skenario baru CRUD dan tema/preview/dropdown/notifikasi; bukan klaim satu run terakhir 12/12.
- [x] Screenshot detail desktop 1440px dan upload ponsel 390px ditinjau; skenario tema/preview lulus axe. Fixture PDF tes hanya menguji penyematan viewer, bukan keterbacaan isi PDF; viewer menyediakan unduhan sebagai fallback.
