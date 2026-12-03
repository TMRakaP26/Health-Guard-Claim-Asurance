# HealthGuard

HealthGuard adalah aplikasi pengajuan, peninjauan, dan pencatatan klaim kesehatan. Klien mengirim data serta dokumen pendukung, analis meninjau klaim yang ditugaskan kepadanya, dan administrator mengelola akun klien/analis, katalog, serta catatan pembayaran.

Repository ini memuat **React + TypeScript**, **Laravel API + Sanctum**, dan **Docker Compose + MySQL 8.4**. Dokumentasi ditinjau terhadap kode pada **29 November 2026**. Diagram memakai Mermaid agar tersimpan bersama kode dan dapat dibaca melalui GitHub atau renderer Markdown yang mendukungnya.

## Daftar isi

- [Tujuan dan batas produk](#tujuan-dan-batas-produk)
- [Stakeholder](#stakeholder)
- [Hak akses](#hak-akses)
- [Workflow bisnis](#workflow-bisnis)
- [Alur lengkap setiap pengguna](#alur-lengkap-setiap-pengguna)
- [Diagram UML dan deployment](#diagram-uml-dan-deployment)
- [Arsitektur](#arsitektur)
- [Teknologi dan tools](#teknologi-dan-tools)
- [Struktur repository](#struktur-repository)
- [Menjalankan aplikasi](#menjalankan-aplikasi)
- [Konfigurasi](#konfigurasi)
- [Keamanan dan integritas data](#keamanan-dan-integritas-data)
- [Pengujian dan CI](#pengujian-dan-ci)
- [Operasional dan deployment](#operasional-dan-deployment)
- [Troubleshooting](#troubleshooting)
- [Peta dokumentasi dan diagram](#peta-dokumentasi-dan-diagram)

## Tujuan dan batas produk

| Kebutuhan | Implementasi |
|---|---|
| Klaim dapat dilacak | ID `CLM-YYYY-NNN`, detail melalui URL, status, dokumen dan histori |
| Data pasien/layanan | Nama pasien, DOB, ID klien turunan akun, rumah sakit, penyakit, jenis/tanggal layanan, nominal dan keterangan |
| Pengajuan bertahap | Empat langkah formulir, draf server, validasi per field, retry/cancel unggahan |
| Tinjauan operasional | Antrean, assignment atomik, keputusan, permintaan dokumen dan chat |
| Pelaporan | Filter/pagination server, statistik seluruh hasil filter, analytics, CSV/XLSX untuk staf |
| Administrasi | CRUD dan undangan klien/analis, aktivasi akun, beban kerja/SLA, katalog, pembayaran dan review penghapusan |
| Pengalaman pengguna | Indonesia/English, IDR, waktu Asia/Jakarta, tema terang/gelap, preview inline, tampilan responsif dan keyboard |

HealthGuard **tidak melakukan transfer bank**, tidak terintegrasi dengan BPJS/sistem rumah sakit, dan tidak otomatis menentukan kelayakan medis atau polis. BPJS lama dipertahankan sebagai data historis; form profil memakai ID sesuai peran. Provider, kategori layanan, kode diagnosis kategori, dan aturan pertanggungan dapat dikelola organisasi. Saran nama penyakit pada formulir merupakan daftar bawaan frontend yang tetap menerima teks manual; analis membuat keputusan. Foto profil bersifat publik melalui storage; dokumen klaim bersifat privat.

## Stakeholder

Ada dua role akun yang dapat diberikan, `client` dan `analyst`. Administrator adalah identitas tunggal terpisah (`admin_accounts`) dengan portal sendiri di `/admin/login`; `admin` bukan role yang dapat diberikan, didaftarkan, atau dipilih dari UI. Stakeholder lain di bawah merupakan tanggung jawab organisasi, bukan role tambahan di UI.

| Stakeholder | Tanggung jawab | Interaksi |
|---|---|---|
| Klien / pemegang akun | Mengelola profil, mengajukan klaim untuk pasien, melengkapi bukti, memantau hasil | Formulir, draf, detail, chat, notifikasi, profil |
| Analis klaim | Mengambil klaim, meninjau bukti, meminta informasi, menetapkan keputusan | Antrean, detail, dokumen, histori, analytics |
| Administrator | Mengelola pengguna/katalog, mengundang klien/analis, mencatat pembayaran, review penghapusan | Administrasi dan detail klaim |
| Tim keuangan | Merekonsiliasi pembayaran di luar aplikasi | Pencatatan melalui admin; belum ada role keuangan terpisah |
| Pemilik produk / pengelola layanan | Menetapkan SLA, kategori, aturan pertanggungan dan kriteria penerimaan | Konfigurasi, katalog, laporan dan QA |
| Pengelola privasi / auditor | Menetapkan retensi serta meninjau akses dan jejak perubahan | Kebijakan organisasi dan histori; belum ada role auditor khusus |
| Pengembang dan QA | Merawat API/UI, migrasi, dokumentasi dan tes | Source code dan CI |
| Operator / DevOps | Deployment, TLS, database, storage, backup dan pemulihan | Docker, Artisan, PowerShell dan infrastruktur |

```mermaid
flowchart LR
    client["Klien"] -->|"Pengajuan, dokumen, chat"| system["HealthGuard"]
    analyst["Analis"] -->|"Assignment dan keputusan"| system
    admin["Administrator"] -->|"Akun, katalog, pembayaran"| system
    system -->|"Status, histori, notifikasi"| client
    system -->|"Antrean dan analytics"| analyst
    owner["Pengelola layanan dan privasi"] -.->|"SLA, polis, retensi"| admin
    finance["Tim keuangan"] -.->|"Referensi pembayaran eksternal"| admin
    operator["Operator"] -->|"Deployment dan pemulihan"| system
    developer["Pengembang dan QA"] -->|"Perubahan teruji"| system
```

## Hak akses

Backend menegakkan otorisasi; penyembunyian menu frontend bukan kontrol keamanan utama.

| Tindakan | Klien | Analis | Administrator (portal `/admin`) |
|---|---|---|---|
| Baca klaim/dokumen/histori | Milik sendiri | Semua klaim | Semua klaim (metadata dokumen, tanpa unduhan) |
| Buat klaim dan draf | Ya | Tidak | Tidak |
| Ajukan ulang | Milik sendiri, status sesuai, belum dibayar | Tidak | Tidak |
| Ambil assignment | Tidak | `Pending` yang belum ditugaskan | Tidak |
| Keputusan / minta dokumen | Tidak | Hanya assigned kepadanya | **Tidak** — keputusan tetap milik analis |
| Kirim chat | Klaim sendiri | Hanya assigned kepadanya | Tidak |
| Unggah dokumen | Klaim sendiri | Lampiran pesan miliknya pada klaim assigned | Tidak |
| Analytics / CSV / XLSX | Tidak | Ya | Agregat melalui `/admin/overview` |
| CRUD akun klien/analis dan katalog | Tidak | Tidak | Ya |
| Catat pembayaran | Tidak | Tidak | Ya |
| Review penghapusan | Tidak | Tidak | Ya, dengan guard retensi |
| 2FA TOTP | Tidak | Opsional | Opsional |

Registrasi publik hanya membuat klien. Analis dibuat langsung oleh administrator, melalui undangan berperan, atau command operator. Administrator tunggal dibuat melalui terminal (`healthguard:create-admin` atau `healthguard:admin:migrate-legacy`); tidak ada registrasi administrator publik dan UI tidak pernah menawarkan role `admin`. Administrator tidak mendapat override keputusan analis.

## Workflow bisnis

### Onboarding akun

1. Operator menjalankan stack dan membuat administrator pertama.
2. Admin mengundang analis atau klien. Tautan undangan berlaku 24 jam dan sekali pakai.
3. Klien mendaftar sendiri dan melengkapi profil.
4. Staf dapat mengaktifkan TOTP dan menyimpan recovery code sekali pakai.
5. Verifikasi email/lupa password membutuhkan mailer yang dikonfigurasi. Login biasa tidak mewajibkan email terverifikasi.

### Pengajuan hingga keputusan

```mermaid
flowchart TD
    login["Klien masuk"] --> patient["1. Identitas pasien"]
    patient --> service["2. Layanan dan nominal"]
    service --> documents["3. Dokumen pendukung"]
    documents --> review["4. Tinjau dan konfirmasi"]
    service -.-> draft["Simpan draf server"]
    draft -.-> patient
    review --> create["API membuat klaim Pending dan histori"]
    create --> upload["Unggah setiap berkas"]
    upload --> complete{"Semua berhasil?"}
    complete -->|"Tidak"| retry["Retry berkas gagal pada ID yang sama"]
    retry --> upload
    complete -->|"Ya"| detail["Detail klaim"]
    detail --> assign["Analis mengambil assignment"]
    assign --> inspect["Tinjau data, dokumen dan histori"]
    inspect --> decision{"Keputusan"}
    decision -->|"Perlu informasi"| needs["Needs Info dan permintaan dokumen"]
    needs --> revise["Klien melengkapi dan mengajukan ulang"]
    revise --> inspect
    decision -->|"Setuju / sebagian / tolak"| result["Simpan keputusan, histori dan notifikasi"]
```

Pembuatan klaim dan pengiriman dokumen adalah request terpisah. Klaim dapat sudah tersimpan saat upload gagal. Retry mempertahankan ID dan melewati berkas yang sudah dikonfirmasi berhasil. Setelah reload, buka detail klaim untuk melanjutkan unggahan. Draf hanya menyimpan data formulir; berkas perlu dipilih ulang.

### Status klaim

```mermaid
stateDiagram-v2
    state "Pending" as pending
    state "Needs Info" as needsInfo
    state "Approved" as approved
    state "Rejected" as rejected
    state "Partially Approved" as partial
    [*] --> pending: Klien mengirim klaim
    pending --> pending: Analis mengambil assignment
    pending --> needsInfo: Perlu informasi
    needsInfo --> pending: Klien mengajukan ulang
    pending --> approved: Persetujuan penuh
    pending --> rejected: Penolakan dengan alasan
    pending --> partial: Persetujuan sebagian
    rejected --> pending: Klien mengajukan ulang
    partial --> pending: Ajukan ulang sebelum pembayaran
```

Diagram menampilkan **alur operasional umum**, bukan seluruh transisi API. Assigned analyst dapat memperbarui keputusan ke salah satu dari lima status selama belum ada pembayaran. Assignment bukan status keenam; klaim yang baru diambil analis tetap `Pending`. Klien tidak dapat mengajukan ulang `Approved`.

| Aturan | Perilaku |
|---|---|
| Nominal | Lebih dari nol, maksimal 99.999.999,99 IDR; paling banyak dua digit desimal |
| Approved | Approved amount sama dengan nominal klaim |
| Partially Approved | Approved amount wajib, positif, tidak melebihi nominal klaim |
| Rejected / Needs Info | Catatan keputusan wajib |
| Resubmit | Hanya pemilik, dari Rejected/Needs Info/Partially Approved, tanpa pembayaran |
| Hasil resubmit | Pending; approved amount kosong; assignment/catatan tetap; snapshot lama masuk histori |
| Sesudah paid | Perubahan keputusan dan resubmit ditolak |
| SLA | Waktu pengajuan awal + `CLAIM_SLA_HOURS`, default 72 jam; tidak reset saat resubmit |

### Pembayaran

```mermaid
stateDiagram-v2
    state "Belum ada catatan" as unpaid
    state "paid" as paid
    state "settled" as settled
    [*] --> unpaid
    unpaid --> paid: Admin mencatat pembayaran klaim approved atau partial
    paid --> settled: Konfirmasi penyelesaian
    settled --> [*]
```

Satu klaim memiliki paling banyak satu catatan pembayaran. Nominal tidak boleh melebihi persetujuan. Transisi ke `settled` mempertahankan nominal dan referensi. Status klaim tidak berubah menjadi status pembayaran. Transaksi bank dilakukan di luar aplikasi.

### Retensi dan penghapusan

Pengguna mengirim permintaan, lalu admin meninjau dengan catatan dan konfirmasi. Approval membutuhkan fitur retensi aktif dan tidak adanya klaim terbuka (`Pending`/`Needs Info`). Penghapusan admin membutuhkan operator. Catatan review dipertahankan dengan relasi user nullable. Purge berdasarkan umur `updated_at` klaim tersedia sebagai command terpisah, belum dijadwalkan otomatis. Lihat [retensi](docs/RETENTION.md) dan [diagram backend](Health_Guard-backend/README.md#retensi-dan-penghapusan).

## Alur lengkap setiap pengguna

### Klien

1. **Masuk atau daftar:** registrasi publik menghasilkan role client. Undangan admin juga dapat membuat klien. Email/password divalidasi; akun nonaktif tidak dapat mengakses API.
2. **Lengkapi profil:** nama, kontak, alamat, tanggal lahir dan foto. ID Client dibuat server dan tidak dapat diedit; DOB menjadi nilai awal pasien dan masih dapat dikoreksi untuk pasien lain.
3. **Pengajuan:** langkah Pasien → Layanan → Dokumen → Tinjau. Rumah sakit dan penyakit menampilkan saran yang menyaring sesuai ketikan serta menerima teks manual. Jenis layanan wajib dipilih dari daftar. Nilai rupiah diformat saat diketik dan dikirim sebagai angka desimal.
4. **Simpan sementara:** draf menyimpan data formulir di server, bukan berkas lokal. Saat membuka kembali draf, pilih ulang dokumen.
5. **Periksa bukti:** foto dan PDF tampil inline segera setelah dipilih. Kirim klaim terlebih dahulu, kemudian upload berkas. Kegagalan upload dapat dicoba ulang tanpa membuat klaim baru atau mengirim ulang berkas yang sudah berhasil.
6. **Pantau:** filter daftar klaim, buka detail, lihat bukti, histori, keputusan, nominal persetujuan, dan catatan pembayaran. Unduhan dokumen tetap melewati otorisasi API.
7. **Lengkapi/revisi:** tanggapi chat/permintaan dokumen. Pengajuan ulang diperbolehkan untuk status yang didukung dan sebelum pembayaran dicatat. Setelah resubmit, status kembali Pending.
8. **Notifikasi dan akun:** popup memberitahu kejadian baru; membuka halaman Notifikasi otomatis menandai semua milik pengguna sebagai dibaca. Pengguna dapat mengganti bahasa/tema, keluar, dan mengirim permintaan penghapusan akun.

### Analis

1. Admin membuat akun atau mengirim undangan berperan analyst. Analis masuk dan dapat mengaktifkan 2FA melalui profil; challenge hanya muncul jika akun memang menggunakan 2FA.
2. Buka antrean belum ditugaskan, periksa klaim, lalu pilih **Ambil tugas**. Assignment atomik mencegah dua analis mengambil klaim yang sama.
3. Pada **Tugas saya**, cocokkan identitas pasien, layanan, nominal, dokumen inline, aturan katalog dan histori. Penyakit merupakan data pengajuan, bukan diagnosis otomatis.
4. Jika bukti kurang, kirim permintaan dokumen dan petunjuk; status menjadi Needs Info. Chat digunakan untuk klarifikasi. Lampiran analis terkait pesan yang dikirimnya.
5. Pilih keputusan secara eksplisit. Approved menyetujui penuh; Partially Approved membutuhkan nominal positif dalam batas klaim; Rejected/Needs Info membutuhkan alasan. Konfirmasi sebelum menyimpan.
6. Keputusan menghasilkan histori dan notifikasi. Klaim yang sudah memiliki pembayaran dibatasi dari perubahan keputusan. SLA dihitung dari pengajuan awal.
7. Gunakan analytics dan ekspor untuk laporan. Analis tidak dapat membuat klaim, mengelola akun, mengubah katalog, atau mencatat pembayaran. Panduannya berfokus pada proses peninjauan.

### Administrator

1. Administrator dibuat operator melalui command, bukan registrasi publik. Portal terpisah ada di `/admin/login` dengan sesi token sendiri; tidak ada menu administrator di portal klien/analis dan tidak ada panduan administrator.
2. Cari pengguna dan periksa beban kerja. Buat akun client/analyst atau undang lewat tautan sekali pakai. Form CRUD memuat identitas, kontak, peran, status dan password.
3. Edit akun: password kosong mempertahankan password lama. Perubahan password/email/peran atau penonaktifan mencabut token aktif; perubahan email menghapus status verifikasi lama.
4. Hapus akun tanpa riwayat setelah konfirmasi. Jika ada klaim/penugasan, gunakan penonaktifan atau proses retensi yang tersedia. Peran akun dengan riwayat tidak dapat diganti. Identitas administrator tidak dapat dibuat, diedit, atau dihapus melalui CRUD ini; hanya command terminal yang dapat memprovisikan atau meresetnya.
5. Kelola katalog rumah sakit dan kategori layanan: kode, nama, status aktif, alamat atau aturan/batas pertanggungan. Katalog aktif menjadi sumber pilihan pada formulir.
6. Tinjau klaim dan laporan. Administrator tidak menggantikan keputusan analis. Untuk klaim disetujui, catat pembayaran paid/settled beserta nominal, referensi, dan tanggal; transfer berlangsung di luar HealthGuard. Setiap mutasi administrator dan baris audit-nya disimpan dalam satu transaksi.
7. Tinjau permintaan penghapusan dengan alasan/konfirmasi dan guard retensi. Operasi backup, restore, TLS dan provisioning tetap tugas operator.

### Fungsionalitas lintas peran

| Fungsi | Perilaku |
|---|---|
| Tema | Tombol Mode gelap di login dan portal; preferensi lokal tersimpan, mengikuti sistem sebelum pilihan eksplisit, sinkron antartab |
| Bahasa | Indonesia/English; label dan format tampilan mengikuti locale |
| Preview | Foto/PDF inline pada upload dan detail; DOC/DOCX memakai unduhan; URL blob dibersihkan saat tidak digunakan |
| Notifikasi | Polling dan SSE opsional; popup kejadian baru; read-all otomatis saat halaman dibuka, dengan retry jika gagal |
| Aksesibilitas | Label form, focus ring, keyboard pada dropdown/dialog/tabel, reduced-motion dan pemeriksaan axe |
| Privasi | Token diperlukan pada dokumen privat; hak akses dicek server untuk setiap request |

## Diagram UML dan deployment

Diagram berikut merangkum implementasi, bukan desain layanan yang belum dibangun. Mermaid tidak memiliki notasi UML use case, object, dan deployment native: ketiganya menggunakan flowchart dengan aktor, batas sistem, instance, dan node deployment yang diberi label eksplisit. Class dan sequence menggunakan tipe diagram Mermaid masing-masing.

| Diagram | Pertanyaan yang dijawab |
|---|---|
| [Use case](#use-case-diagram) | Siapa dapat melakukan tindakan apa? |
| [Class](#class-diagram-domain) | Entitas, atribut utama, dan relasi apa yang disimpan? |
| [Sequence klaim](#sequence-diagram-pengajuan-dan-keputusan) | Bagaimana pengajuan, upload, peninjauan, dan notifikasi berjalan? |
| [Sequence akun](#sequence-diagram-crud-akun) | Bagaimana admin membuat, mengedit, dan menghapus akun? |
| [Object](#object-diagram) | Seperti apa contoh instance data yang saling terhubung? |
| [Deployment](#deployment-diagram) | Di mana UI, API, database, dan berkas dijalankan/disimpan? |

### Use case diagram

```mermaid
flowchart LR
  C["Aktor: Klien"]
  A["Aktor: Analis"]
  M["Aktor: Administrator"]
  O["Aktor: Operator"]
  subgraph HG["Batas sistem HealthGuard"]
    LOGIN([Masuk dan kelola profil])
    CLAIM([Ajukan atau revisi klaim])
    DRAFT([Simpan dan lanjutkan draf])
    DOC([Preview dan unduh bukti])
    ASSIGN([Ambil tugas])
    REVIEW([Tinjau dan putuskan klaim])
    MORE([Minta dokumen tambahan])
    CHAT([Kirim chat dan lampiran])
    NOTICE([Baca notifikasi])
    REPORT([Analytics dan ekspor])
    USERS([CRUD dan undang klien atau analis])
    CATALOG([Kelola katalog])
    PAY([Catat pembayaran])
    DELETE([Tinjau permintaan penghapusan])
    REQUESTDELETE([Ajukan penghapusan akun])
    OPS([Provisioning backup dan restore])
  end
  C --> LOGIN & CLAIM & DRAFT & DOC & CHAT & NOTICE & REQUESTDELETE
  A --> LOGIN & ASSIGN & REVIEW & MORE & DOC & CHAT & NOTICE & REPORT & REQUESTDELETE
  M --> LOGIN & DOC & NOTICE & REPORT & USERS & CATALOG & PAY & DELETE & REQUESTDELETE
  O --> OPS
  MORE -. "perluasan saat bukti kurang" .-> REVIEW
  REVIEW -. "bukti untuk peninjauan" .-> DOC
```

Koneksi menggambarkan kewenangan peran, bukan berarti seluruh tindakan boleh dilakukan pada setiap klaim. Policy membatasi kepemilikan klien, assignment analis, status klaim, dan keberadaan pembayaran.

### Class diagram domain

```mermaid
classDiagram
  class User {
    int id
    string role
    string email
    bool is_active
    claims()
    assignments()
    isAnalyst()
  }
  class AdminAccount {
    string email
    string password
    bool is_active
    string singleton_key
  }
  class Claim {
    string claim_id
    decimal amount
    decimal approved_amount
    ClaimStatus status
    int assigned_to
    documents()
    histories()
  }
  class Document {
    string file_name
    string mime_type
    string file_path
  }
  class ClaimHistory {
    string event
    string from_status
    string to_status
    string notes
  }
  class ClaimMessage {
    string body
  }
  class ClaimDocumentRequest {
    string title
    string instructions
    string status
  }
  class ClaimPayment {
    decimal amount
    string status
    string reference
  }
  class ClaimDraft {
    json data
  }
  class Notification {
    string title
    bool is_read
  }
  class AnalystInvitation {
    string email
    string role
    string token_hash
    datetime expires_at
  }
  class DeletionRequest {
    string status
    string review_notes
  }
  class Provider {
    string code
    string name
    bool is_active
  }
  class ClaimCategory {
    string name
    decimal coverage_limit
    string coverage_rules
  }
  User "1" --> "0..*" Claim : pemilik
  User "0..1" --> "0..*" Claim : assigned analyst
  Claim "1" --> "0..*" Document : bukti
  Claim "1" --> "0..*" ClaimHistory : histori
  Claim "1" --> "0..*" ClaimMessage : percakapan
  Claim "1" --> "0..*" ClaimDocumentRequest : permintaan
  Claim "1" --> "0..1" ClaimPayment : pembayaran
  User "1" --> "0..*" ClaimDraft : draf
  User "1" --> "0..*" Notification : penerima
  User "0..1" --> "0..*" ClaimHistory : actor
  User "0..1" --> "0..*" AnalystInvitation : mengundang
  User "0..1" --> "0..*" ClaimMessage : pengirim
  User "0..1" --> "0..*" ClaimDocumentRequest : meminta
  User "0..1" --> "0..*" ClaimPayment : mencatat
  ClaimMessage "0..1" --> "0..*" Document : lampiran
  ClaimDocumentRequest "0..1" --> "0..*" Document : pemenuhan
  User "0..1" --> "0..*" DeletionRequest : pemohon
  ClaimCategory ..> Claim : aturan berdasarkan nama jenis
  Provider ..> Claim : saran nama rumah sakit
```

`User` mewakili semua peran; client/analyst/admin bukan tiga tabel atau subclass. Nama rumah sakit dan jenis layanan disimpan sebagai nilai pada klaim, bukan relasi foreign key ke katalog. Relasi histori/penghapusan dapat nullable untuk mempertahankan jejak setelah proses retensi. Diagram menampilkan atribut penting; skema lengkap terdapat pada migrasi backend.

Kardinalitas `0..1` berarti opsional dan maksimal satu, sedangkan `0..*` berarti nol atau banyak. `Claim.claim_id` adalah kode publik; foreign key `claim_id` pada tabel anak mengacu ke primary key numerik `claims.id`. Walaupun model menyediakan metode `payments()`, constraint unik database membatasi pembayaran menjadi satu catatan per klaim. Garis putus-putus katalog menunjukkan penggunaan data, bukan foreign key.

### Sequence diagram pengajuan dan keputusan

Semua endpoint relatif pada diagram berada di bawah prefix `/api`. Browser analis digambar langsung berinteraksi dengan API untuk meringkas alur; interaksi sebenarnya tetap melalui portal React.

```mermaid
sequenceDiagram
  actor C as Klien
  participant UI as React portal
  participant API as Laravel API
  participant DB as Database
  participant FS as Private storage
  actor A as Analis
  C->>UI: Isi data dan pilih dokumen
  UI-->>C: Preview lokal foto/PDF
  C->>UI: Konfirmasi pengajuan
  UI->>API: POST /claims + bearer
  API->>API: Validasi dan policy
  API->>DB: Transaksi klaim Pending, histori, notifikasi
  API-->>UI: ID klaim
  loop Setiap berkas belum berhasil
    UI->>API: POST /claims/id/documents
    API->>FS: Simpan berkas privat tervalidasi
    API->>DB: Metadata dan histori upload
    API-->>UI: Sukses atau error untuk retry
  end
  A->>API: POST /claims/id/assign
  API->>DB: Lock dan assignment atomik
  API-->>A: Klaim assigned
  A->>API: GET dokumen/download + bearer
  API->>API: Periksa hak akses
  API->>FS: Baca berkas
  API-->>A: Blob untuk preview inline
  alt Bukti belum cukup
    A->>API: POST document-requests
    API->>DB: Needs Info, histori, notifikasi
    C->>API: Lengkapi bukti dan PUT klaim
    API->>DB: Kembali Pending
  else Keputusan akhir
    A->>API: PATCH status setelah konfirmasi
    API->>DB: Status, nominal, histori, notifikasi
  end
  C->>UI: Buka Notifikasi
  UI->>API: POST /notifications/read-all
  API->>DB: Tandai hanya milik klien sebagai dibaca
  UI->>API: Muat daftar dan unread-count
  API-->>UI: Daftar dan badge terbaru
```

### Sequence diagram CRUD akun

Middleware `auth:admin` + `admin.scope` memastikan token milik `AdminAccount` yang aktif sebelum controller dijalankan; token klien/analis ditolak 401. Pemeriksaan riwayat, pembaruan akun dan penulisan audit dilakukan dalam satu transaksi; validasi gagal mengembalikan error ke form tanpa menyimpan perubahan parsial.

```mermaid
sequenceDiagram
  actor M as Admin
  participant UI as Administrasi
  participant API as AdminController
  participant DB as Database
  M->>UI: Isi akun client/analyst
  UI->>API: POST /admin/users
  API->>API: Middleware admin, validasi, hash password
  API->>DB: Simpan User
  API-->>UI: UserResource tanpa secret
  M->>UI: Edit akun
  UI->>API: PUT /admin/users/id
  API->>DB: Lock akun dan periksa riwayat
  API->>DB: Simpan perubahan; cabut token jika sensitif
  API-->>UI: Akun terbaru
  M->>UI: Konfirmasi hapus
  UI->>API: DELETE /admin/users/id, confirm=true
  alt Akun admin atau memiliki klaim/penugasan
    API-->>UI: 403/409; akun tetap ada
  else Akun tanpa riwayat
    API->>DB: Hapus token dan akun
    API-->>UI: 204
  end
```

### Object diagram

Snapshot **fiktif**, hanya untuk menjelaskan instance dan hubungan. Bukan data pasien nyata atau seed produksi. Snapshot memperlihatkan klaim setelah persetujuan parsial dan sebelum pembayaran dicatat.

```mermaid
flowchart LR
  U["klien17 : User<br/>id = 17<br/>role = client"]
  A["analis4 : User<br/>id = 4<br/>role = analyst"]
  C["klaim42 : Claim<br/>claim_id = CLM-2026-042<br/>amount = 1500000.00<br/>approved_amount = 1200000.00<br/>status = Partially Approved"]
  D["bukti8 : Document<br/>file_name = kuitansi.pdf<br/>mime_type = application/pdf"]
  H["histori9 : ClaimHistory<br/>event = status_changed<br/>from_status = Pending<br/>to_status = Partially Approved"]
  N["notif10 : Notification<br/>is_read = false"]
  U -->|user_id| C
  A -->|assigned_to| C
  C --> D
  C --> H
  A -->|actor_id| H
  U -->|penerima| N
```

Pada snapshot ini, `klaim42.user_id = 17` dan `klaim42.assigned_to = 4`. Bukti dan histori mengacu ke ID database klaim; `histori9.actor_id = 4` menunjukkan analis yang membuat keputusan. Notifikasi dimiliki klien 17. Catatan pembayaran belum ada, sehingga nominal persetujuan belum berarti dana telah ditransfer.

### Deployment diagram

Topologi berikut mengikuti `compose.yaml`. TLS/reverse proxy publik merupakan konfigurasi operator di luar tiga service inti; SMTP/Mailpit bersifat opsional.

```mermaid
flowchart TB
  B["Perangkat pengguna<br/>Browser: React SPA"]
  TLS["Host reverse proxy / TLS<br/>Dikonfigurasi operator untuk akses publik"]
  subgraph HOST["Host Docker / VM"]
    PORT["127.0.0.1:8080 default"]
    subgraph NET["Jaringan internal Docker Compose"]
      FE["frontend<br/>Nginx :80<br/>Aset hasil Vite dan proxy API"]
      BE["backend<br/>Apache + PHP / Laravel<br/>Sanctum, policy, transaksi"]
      DB["db<br/>MySQL 8.4 :3306"]
      MAIL["mailpit opsional<br/>profil mail-dev"]
    end
    VDB[("Volume dbdata")]
    VS[("Volume storage<br/>Dokumen privat dan foto profil")]
    VA[("Volume appdata")]
  end
  B -->|HTTPS jika dipublikasikan| TLS
  TLS --> PORT
  PORT --> FE
  FE -->|API dan storage yang diizinkan| BE
  BE --> DB
  DB --> VDB
  BE --> VS
  BE --> VA
  BE -. email opsional .-> MAIL
  DEV["GitHub Actions / operator<br/>build, test, deployment"] -.-> HOST
```

Database tidak dipublikasikan melalui port host pada Compose ini. Dokumen privat disajikan melalui controller yang memeriksa izin, bukan direktori publik Nginx. Foto profil memiliki jalur publik terpisah. Queue dikonfigurasi sinkron; tidak ada service Redis atau worker mandiri pada topologi bawaan. Untuk Azure, Terraform menyediakan infrastruktur opsional, bukan bukti bahwa suatu deployment publik sedang aktif.

Pada pengembangan lokal tanpa Docker, Vite melayani frontend dan `php artisan serve` menjalankan API; SQLite dapat menggantikan MySQL. Pada host Compose lokal, browser dapat langsung mengakses `http://127.0.0.1:8080` tanpa node TLS. Akses publik memerlukan proxy/TLS yang disiapkan operator. Backup perlu mencakup database, dokumen, serta konfigurasi/kunci aplikasi agar data terenkripsi dapat dipulihkan.

## Arsitektur

```mermaid
flowchart TB
    browser["Browser: React SPA"] -->|"HTTP lokal / HTTPS lewat proxy eksternal"| nginx["Frontend: Nginx"]
    nginx -->|"Aset dan fallback SPA"| assets["Hasil build Vite"]
    nginx -->|"/api dan /storage"| backend["Apache + Laravel + Sanctum"]
    backend -->|"SQL dan transaksi"| mysql["MySQL 8.4"]
    mysql --> dbdata[("Volume dbdata")]
    backend --> appdata[("Volume appdata: APP_KEY")]
    backend --> storage[("Volume storage: dokumen privat dan foto publik")]
    backend -.->|"Email opsional"| smtp["SMTP / Mailpit lokal"]
```

Compose hanya memublikasikan frontend pada `127.0.0.1:8080` secara default. Backend dan database tidak membuka port host. `/storage/documents/` ditolak; dokumen diunduh lewat API terautentikasi. TLS/domain/reverse proxy publik dikelola di luar stack standar.

```mermaid
sequenceDiagram
    participant C as Browser klien
    participant A as Laravel API
    participant D as Database
    participant S as Storage privat
    participant R as Browser analis
    C->>A: POST /api/login
    A-->>C: User dan bearer token
    C->>A: POST /api/claims dengan token
    A->>D: Transaksi sequence, klaim, histori dan notifikasi
    D-->>A: Commit
    A-->>C: 201 dan claim_id
    loop Setiap dokumen
        C->>A: POST /api/claims/{id}/documents
        A->>S: Simpan berkas tervalidasi
        A->>D: Metadata dan histori
        A-->>C: Dokumen berhasil atau error untuk retry
    end
    R->>A: POST /api/claims/{id}/assign
    A->>D: Lock klaim, assignment dan histori
    R->>A: PATCH /api/claims/{id}/status
    A->>D: Validasi assignment, keputusan dan histori
    C->>A: GET /api/notifications/unread-count
    A-->>C: Jumlah notifikasi akun klien
```

Lihat [ERD backend](Health_Guard-backend/README.md#model-data-dan-erd) dan [komponen frontend](Health_Guard-frontend/README.md#arsitektur-frontend) untuk struktur internal.

## Teknologi dan tools

Versi berasal dari manifest, Dockerfile dan CI repository, bukan klaim versi terbaru. Lockfile menentukan versi instalasi tepat.

| Lapisan | Teknologi | Penggunaan |
|---|---|---|
| UI | React 18.3.1, TypeScript 5.8, React Router 7.13 | SPA, routing, tipe data |
| HTTP/feedback | Axios, Sonner | API bearer, sesi, toast |
| Build/style | Vite 6.3.5, plugin React, CSS lokal | Aset dan tampilan portal |
| Ekspor | SheetJS `xlsx` | Konversi CSV server menjadi XLSX di browser |
| API | PHP `^8.3`, Laravel `^13.8`, Sanctum `^4.3` | Validasi, policy, transaksi, token |
| Container | PHP 8.4 + Apache, Node 22 saat build, Nginx | Runtime API dan penyajian SPA |
| Database | MySQL 8.4; SQLite lokal/tes/import | Data relasional |
| Tool PHP | Composer 2, Artisan, PHPUnit 12, Pint | Dependensi, command, tes, format |
| Tool UI | npm, ESLint 9, Prettier 3, Vitest 3, Testing Library | Install, lint, format, tes komponen |
| Browser QA | Playwright, axe-core | Workflow, keyboard, responsivitas, aksesibilitas otomatis |
| Operasional | Docker Compose, PowerShell, GitHub Actions | Orkestrasi, backup/restore, CI |
| Email lokal | Mailpit 1.27, profil `mail-dev` | Menangkap email uji |
| Infrastruktur opsional | Terraform ≥1.5, AzureRM, random | Provisioning VM Azure |
| Version control | Git, `auto-sync.ps1` opsional | Riwayat kode; watcher dapat commit/push otomatis |

Package JavaScript backend adalah scaffold Laravel; **UI utama ada di frontend**. Compose tidak memiliki Redis, worker queue terpisah atau WebSocket. Queue memakai `sync`; notifikasi default polling 30 detik, SSE opt-in.

## Struktur repository

```text
.
├── README.md                     # Produk, stakeholder, workflow dan onboarding
├── IMPROVEMENT.md                # Backlog dan acceptance criteria
├── DOCKER.md                     # Runbook deployment, migrasi, backup, restore
├── compose.yaml                 # MySQL, API, frontend, Mailpit opsional
├── .env.example                 # Konfigurasi Compose lokal
├── main.tf                      # Provisioning Azure opsional
├── auto-sync.ps1                 # Watcher Git, bukan runtime aplikasi
├── .github/workflows/ci.yml      # Backend, frontend, E2E, Docker checks
├── docker/                      # Backup, restore, smoke, concurrency checks
├── docs/                        # API, ADR, QA, retensi, bukti implementasi
├── Health_Guard-backend/
│   ├── app/                     # Controller, request, policy, service, model, resource
│   ├── database/                # Migration, factory, seeder
│   ├── routes/                  # API, web/health, console
│   ├── tests/                   # PHPUnit
│   └── docker/                  # Apache, entrypoint, upload limits
└── Health_Guard-frontend/
    ├── src/app/portal/          # UI bisnis
    ├── src/app/api/             # Axios/interceptor
    ├── src/app/state/           # Authentication
    ├── src/styles/             # CSS
    ├── tests/                  # Komponen, security, E2E
    └── docker/                 # Nginx
```

## Menjalankan aplikasi

### Docker Compose

Prasyarat: Git, Docker Engine/Desktop dengan Linux containers dan Compose yang mendukung `--wait`. Node/PHP lokal tidak diperlukan untuk menjalankan image.

Dari root repository, untuk instalasi baru:

```powershell
Copy-Item .env.example .env
# Edit .env: sesuaikan password database dan lingkungan.
docker compose up -d --build --wait
docker compose ps
docker compose exec backend php artisan healthguard:create-admin admin@example.test --name="Administrator"
```

Di Bash gunakan `cp .env.example .env`. Jangan menimpa konfigurasi yang sudah digunakan. Command admin meminta password secara tersembunyi. Buka **http://localhost:8080**, login admin, undang analis; klien mendaftar sendiri. Tidak ada akun demo otomatis.

Contoh root memakai `APP_ENV=local`; produksi membutuhkan `production`, password unik/kuat dan [konfigurasi produksi](DOCKER.md#produksi). Default Compose tanpa override adalah `production`.

### Pengembangan tanpa Docker

Gunakan Node 22/npm, PHP sesuai manifest beserta ekstensi, Composer 2, SQLite/MySQL. Buka dua terminal:

1. Ikuti [setup backend](Health_Guard-backend/README.md#pengembangan-lokal): dependensi, env, database, key, migrasi, server port 8000.
2. Ikuti [setup frontend](Health_Guard-frontend/README.md#pengembangan-lokal): `npm ci`, Vite port 5173.
3. Buka **http://127.0.0.1:5173**. Proxy Vite meneruskan `/api` dan `/storage`.

`.env` root dipakai Compose; `Health_Guard-backend/.env` dipakai Laravel lokal. Keduanya berbeda.

## Konfigurasi

| Variabel | Default Compose | Fungsi |
|---|---|---|
| `HEALTHGUARD_PORT` | `8080` | Port frontend loopback |
| `PUBLIC_URL` | `http://localhost:8080` | Menjadi APP_URL dan FRONTEND_URL backend |
| `DB_DATABASE`, `DB_USERNAME` | `healthguard` | Database/akun aplikasi |
| `DB_PASSWORD`, `DB_ROOT_PASSWORD` | Wajib | Kredensial MySQL |
| `APP_KEY` | Kosong pada instalasi baru | Entrypoint membuat dan mempertahankan key di appdata |
| `SANCTUM_TOKEN_EXPIRATION` | `480` | Masa token, menit |
| `CLAIM_SLA_HOURS` | `72` | SLA sejak pengajuan awal |
| `FEATURE_MESSAGES`, `FEATURE_PAYMENTS` | `true` | Chat dan catatan pembayaran |
| `FEATURE_EMAIL`, `FEATURE_REALTIME` | `false` | Email dan SSE opsional |
| `FEATURE_RETENTION`, `RETENTION_DAYS` | `false`, `0` | Guard penghapusan dan umur purge |
| `DEMO_SEED_ENABLED` | `false` | Izin demo seeder hanya local/testing |
| `TRUSTED_PROXIES`, `TRUSTED_HOSTS` | Kosong | Proxy/hostname tepercaya |

Email lokal: set `FEATURE_EMAIL=true`, `MAIL_MAILER=smtp`, `MAIL_HOST=mailpit`, `MAIL_PORT=1025`, lalu `docker compose --profile mail-dev up -d --build --wait`. UI Mailpit: **http://localhost:8025**. Email notifikasi klaim dikirim setelah commit kepada pengguna aktif dengan email terverifikasi, tanpa rincian medis.

## Keamanan dan integritas data

- Sanctum bearer token disimpan frontend di `localStorage`. Quick sign-in hanya menyimpan nama/email/role dan tetap meminta password.
- Password berubah, logout semua perangkat, atau deaktivasi akun mencabut token terkait. TOTP staf mencegah replay; recovery code sekali pakai.
- Backend memeriksa role, ownership dan assignment; klien tidak dapat membaca klaim klien lain.
- Dokumen PDF/JPG/PNG/DOC/DOCX divalidasi ekstensi, MIME/konten dan ukuran 1 byte–10 MB; foto JPG/PNG maksimal 2 MB.
- ID klaim, assignment dan keputusan memakai transaksi/locking. Histori tidak memiliki API edit/delete; penghapusan melalui retensi berizin tetap dapat menghapus relasi.
- Backup harus mencakup database, storage dan APP_KEY yang cocok untuk data 2FA terenkripsi.
- Log API menyimpan request ID, route, status dan durasi. Jangan menambahkan token/body/dokumen/data pasien ke log atau commit.

## Pengujian dan CI

```mermaid
flowchart LR
    change["Push / pull request"] --> backendJob["PHP: SQLite + MySQL tests dan Pint"]
    change --> frontendJob["Node: typecheck, lint, unit, security, build"]
    change --> browserJob["Playwright + axe, data disposable"]
    change --> dockerJob["Compose build dan HTTP smoke"]
    dockerJob --> concurrency["Concurrency dan indeks MySQL"]
    concurrency --> persistence["Recreate container dan persistensi"]
    persistence --> recovery["Backup, validasi manifest, restore terisolasi"]
    backendJob --> review["Hasil untuk review"]
    frontendJob --> review
    browserJob --> review
    recovery --> review
```

[Workflow CI](.github/workflows/ci.yml) tidak otomatis deploy produksi. Perintah lokal tersedia pada README backend/frontend. E2E menggunakan PHP/Vite port 8011/4173 dengan SQLite/storage sementara, bukan database deployment.

Bukti **22 November 2026**: backend 167 tes lulus, 2 skip khusus database, 859 asersi; Pint lulus; frontend 33 tes dan 5 tes cookie-security lulus; typecheck/lint/build lulus; 9 tes browser lulus dan 2 tes terarah lulus setelah perbaikan validasi. Ini bukti bertanggal pada revisi yang dicatat, bukan status CI langsung commit berikutnya.

[Backlog](IMPROVEMENT.md) tercatat 64/64 selesai menurut kriteria QA otomatis yang disetujui pengguna. Audit suara NVDA/VoiceOver, native picker, zoom browser aktual, konfigurasi produksi dan uji beban tidak dibuktikan oleh hasil tersebut. Rincian: [implementasi](docs/IMPLEMENTATION.md), [QA](docs/QA.md), [cakupan tes](docs/TEST-COVERAGE.md).

## Operasional dan deployment

| Area | Tindakan / rujukan |
|---|---|
| Status/log | `docker compose ps`; `docker compose logs --tail=100 backend` |
| Liveness | Frontend `/healthz`; backend internal `/up` |
| Readiness | Backend internal `/health/ready` memeriksa DB; bukan route SPA frontend |
| Backup/restore | [DOCKER.md](DOCKER.md), script PowerShell `docker/` |
| SQLite lama | Import ke MySQL kosong, pertahankan key, rekonsiliasi file/record |
| Retensi | [RETENTION.md](docs/RETENTION.md); dry run/review sebelum apply; belum ada scheduler otomatis |
| Upgrade | Backup, uji stack terisolasi, cutover; pertahankan volume |
| Observabilitas | Rotasi log container; pengumpulan log/alerting organisasi dikonfigurasi terpisah |

### Azure opsional

[main.tf](main.tf) mendefinisikan resource group, VNet/subnet, NSG, public IP, NIC dan VM Ubuntu 24.04. Bootstrap memasang Docker, clone repository, build stack, mengubah frontend menjadi publik pada port 80, lalu mencoba membuat admin. Ini berbeda dari Compose standar yang bind loopback.

VM memakai autentikasi password; SSH dibuka jika `ssh_allowed_cidr` diisi. Bootstrap belum memasang TLS; state Terraform berisi nilai sensitif. Jalur ini membutuhkan review operator. VM memeriksa `origin/main` setiap 10 menit melalui `healthguard-sync.timer`: hanya kontainer yang sumbernya berubah yang dibangun ulang, database dan volume tidak disentuh, dan SHA yang berhasil dipasang disimpan agar build gagal dicoba lagi. Log ada di `/var/log/healthguard-sync.log`. README ini tidak menjalankan provisioning atau menyatakan kondisi deployment Azure saat ini.

### Auto-sync Git opsional

[auto-sync.ps1](auto-sync.ps1) melakukan add/commit/push ketika dijalankan. Script bukan service aplikasi atau bagian CI. Periksa branch dan ignore rules sebelum memakainya; env, backup, trace browser dan build tidak perlu dipublikasikan. Kontributor dapat memakai workflow Git biasa tanpa watcher.

## Troubleshooting

| Gejala | Pemeriksaan |
|---|---|
| Compose gagal membaca password | Cek env root dan variabel DB; produksi menolak nilai contoh |
| Backend tidak ready | Health MySQL, log backend, DB dan akses volume |
| Login ulang setelah ubah password | Normal: token dicabut |
| Keputusan mendapat 403 | Role analis dan assignment harus sesuai |
| Resubmit/assignment mendapat 409 | Status tidak sesuai, assignment sudah diambil, atau klaim sudah dibayar |
| Upload gagal | MIME/ekstensi/ukuran; retry pada klaim yang sama |
| Foto lokal tidak tampil | Jalankan `php artisan storage:link` pada backend lokal |
| Email tidak terkirim | Feature flag, mailer dan SMTP; `array` tidak mengirim keluar |
| PowerShell memblokir npm.ps1 | Gunakan `npm.cmd`, tanpa mengubah execution policy |
| E2E tidak mulai | PHP/browser/dependensi tersedia; port 4173/8011 kosong |
| Deep link 404 | Server frontend perlu SPA fallback seperti Nginx repository |

## Peta dokumentasi dan diagram

| Dokumen | Isi / diagram |
|---|---|
| [README root](README.md) | Stakeholder, seluruh alur pengguna, use case, class, sequence, object, deployment, state klaim/pembayaran, tools dan CI |
| [Backend](Health_Guard-backend/README.md) | Setup PHP, lapisan API, ERD, auth, dokumen privat, retensi, command |
| [Frontend](Health_Guard-frontend/README.md) | Setup Node, route, komponen, aliran data, form/retry dan tes |
| [API](docs/API.md) | Kontrak endpoint; routes/requests/resources menjadi rujukan implementasi |
| [ADR](docs/ADR.md) | Keputusan arsitektur dan definisi metrik |
| [Docker](DOCKER.md) | Instalasi, migrasi, backup, restore, produksi |
| [QA](docs/QA.md) / [cakupan](docs/TEST-COVERAGE.md) | Skenario dan batas verifikasi |
| [Implementasi](docs/IMPLEMENTATION.md) | Hasil bertanggal dan revisi kode |
| [Retensi](docs/RETENTION.md) | Kebijakan penghapusan |
| [Improvement](IMPROVEMENT.md) | Backlog dan kriteria penerimaan |

Untuk kontribusi: pahami role/policy, gunakan migrasi untuk perubahan skema, perbarui tes/dokumentasi terdampak, jalankan pemeriksaan relevan. Pertahankan lima string status API dan jangan memakai fixture demo pada produksi.

Perubahan portal 28 November 2026 dan hasil verifikasinya dilacak di [plan/progres](docs/PLAN-PROGRESS-2026-11-28.md).

Perubahan CRUD, preview inline, tema, notifikasi, dropdown, dan dokumentasi terbaru dilacak di [plan/progres 29 November 2026](docs/PLAN-PROGRESS-2026-11-29.md).
