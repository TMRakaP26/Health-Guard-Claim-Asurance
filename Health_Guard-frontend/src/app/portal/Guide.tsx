import { Link, Navigate } from "react-router";
import { useAuth } from "../state/AuthContext";
import { useLocale } from "./locale";

export function Guide() {
  const { user } = useAuth();
  const { t } = useLocale();
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  const analyst = user?.role === "analyst";
  const sections: [string, string, string, string][] = analyst
    ? [
        [
          "1. Pilih dan ambil klaim",
          "1. Select and take a claim",
          "Buka Belum ditugaskan, filter klaim Pending, lalu periksa detailnya. Klik Ambil tugas untuk menugaskannya kepada Anda. Klaim tetap Pending selama ditinjau. Jika analis lain sudah mengambilnya, muat ulang antrean. Hanya analis yang ditugaskan dapat memberi keputusan dan mengirim pesan.",
          "Open Unassigned, filter Pending claims and inspect the details. Take the claim to assign it to yourself. It stays Pending during review. If another analyst has taken it, refresh the queue. Only the assigned analyst can decide and send messages.",
        ],
        [
          "2. Periksa bukti dan data pasien",
          "2. Review evidence and patient details",
          "Cocokkan nama dan tanggal lahir pasien, rumah sakit, tanggal layanan, jenis layanan, penyakit, dan nominal dengan dokumen. Foto/PDF langsung terlihat di halaman; gunakan Unduh untuk menyimpan salinan. Baca aturan kategori serta histori klaim sebelum mengambil keputusan; pilihan penyakit bukan diagnosis otomatis.",
          "Match the patient's name and birth date, hospital, service date, service type, disease and amount against the documents. Images/PDFs appear inline; download a copy if needed. Read category rules and claim history before deciding; disease suggestions do not provide an automatic diagnosis.",
        ],
        [
          "3. Minta kelengkapan",
          "3. Request more information",
          "Gunakan Minta dokumen tambahan. Isi judul dokumen dan petunjuk yang spesifik, lalu kirim; status menjadi Needs Info. Gunakan chat untuk menjelaskan kekurangan. Klien mengunggah bukti dan mengajukan ulang sebelum tinjauan dilanjutkan. Lampiran chat diunggah setelah pesan dikirim.",
          "Use Request additional document. Provide a specific document title and instructions, then send; the status becomes Needs Info. Explain missing information in chat. The client uploads evidence and resubmits for further review. Chat attachments are uploaded after sending the message.",
        ],
        [
          "4. Catat keputusan",
          "4. Record a decision",
          "Approved menyetujui seluruh nominal. Partially Approved memerlukan nominal positif yang tidak melebihi klaim; pemisah ribuan otomatis membantu input rupiah. Rejected dan Needs Info memerlukan catatan yang jelas. Klik Tinjau keputusan, periksa ringkasannya, lalu Konfirmasi & simpan. Klaim yang sudah dibayar tidak dapat diubah keputusannya.",
          "Approved accepts the full amount. Partially Approved requires a positive amount no greater than the claim; automatic separators help enter rupiah amounts. Rejected and Needs Info require clear notes. Review the decision and confirm to save. Decisions cannot be changed after payment.",
        ],
        [
          "5. Pantau tugas dan SLA",
          "5. Monitor assignments and SLA",
          "Gunakan Tugas saya untuk pekerjaan yang sudah Anda ambil. Batas SLA dihitung dari pengajuan pertama dan tidak diulang saat resubmit. Pantau notifikasi untuk bukti atau pesan baru. Analitik dan ekspor membantu meninjau hasil; pencatatan pembayaran menjadi tugas admin.",
          "Use My assignments for claims you have taken. SLA runs from the initial submission and does not restart on resubmission. Watch notifications for new evidence or messages. Analytics and exports help review results; administrators record payments.",
        ],
      ]
    : [
        [
          "1. Lengkapi profil",
          "1. Complete your profile",
          "Isi nama, kontak, dan tanggal lahir di Profil & keamanan, lalu simpan. Nama dan tanggal lahir terisi otomatis pada pengajuan baru jika tersedia. Koreksi keduanya jika pasien berbeda dari pemilik akun. ID Client dibuat otomatis dan tidak dapat diedit.",
          "Save your name, contact details and birth date in Profile & security. Your name and birth date automatically fill new claims when available. Correct them if the patient differs from the account holder. Your Client ID is generated automatically and cannot be edited.",
        ],
        [
          "2. Isi pengajuan dalam empat langkah",
          "2. Complete the four submission steps",
          "Buka Ajukan klaim: periksa identitas pasien, isi data layanan dan nominal, pilih dokumen, lalu tinjau ringkasan. Jenis layanan wajib dipilih dari dropdown. Rumah sakit dan penyakit dapat diketik; dropdown saran menyesuaikan teks yang Anda masukkan. Masukkan nominal positif dalam rupiah. Simpan draf jika belum siap; draf tidak masuk antrean analis.",
          "Open New claim: check patient details, enter service details and amount, select documents, then review the summary. Select a service type from the dropdown. Type a hospital or disease to filter suggestions, or keep your own text from the documents. Enter a positive rupiah amount. Save a draft if you are not ready; drafts do not enter the analyst queue.",
        ],
        [
          "3. Unggah dan periksa dokumen",
          "3. Upload and check documents",
          "Gunakan PDF, JPG, JPEG atau PNG, maksimal 10 MB per berkas. Pastikan bukti terbaca dan sesuai klaim. Draf tidak menyimpan pilihan berkas; pilih ulang setelah membuka draf. Jika upload gagal, coba ulang pada klaim yang sama. Setelah reload, buka detail klaim untuk melanjutkan upload. Foto/PDF langsung terlihat setelah berkas dipilih dan pada detail klaim; jika PDF tidak tampil, gunakan Unduh.",
          "Use PDF, JPG, JPEG or PNG, up to 10 MB per file. Make sure evidence is readable and relevant. Drafts do not preserve selected files; select them again when reopening. If an upload fails, retry on the same claim. After reloading, continue uploading from claim details. Preview images/PDFs; download a PDF if it cannot display.",
        ],
        [
          "4. Pahami status dan perbaikan",
          "4. Understand statuses and revisions",
          "Pending berarti menunggu atau sedang ditinjau. Needs Info berarti ada informasi yang harus dilengkapi. Approved berarti disetujui penuh; Partially Approved berarti sebagian; Rejected berarti ditolak. Baca catatan analis dan histori. Pada Needs Info, Rejected, atau Partially Approved yang belum dibayar, gunakan Perbaiki & ajukan ulang. Status kembali Pending dengan ID yang sama.",
          "Pending means waiting or under review. Needs Info requires more information. Approved means full approval, Partially Approved means partial approval, and Rejected means declined. Read the analyst's notes and history. For unpaid Needs Info, Rejected or Partially Approved claims, use Edit & resubmit. The status returns to Pending with the same ID.",
        ],
        [
          "5. Chat, notifikasi, dan pembayaran",
          "5. Chat, notifications and payment",
          "Gunakan chat di detail klaim untuk berkomunikasi dengan analis. Jika ada permintaan dokumen, pilih permintaan yang sesuai saat upload. Popup memberitahu notifikasi baru saat aplikasi terbuka; seluruh pesan tersedia di halaman Notifikasi dan otomatis ditandai dibaca saat halaman dibuka. Catatan paid/settled dicatat admin dan terpisah dari status klaim. Transfer uang dilakukan di luar aplikasi.",
          "Use claim chat to communicate with your analyst. Select the matching document request when uploading requested evidence. Popups announce new notifications while the app is open; all notices remain on the Notifications page and are marked read automatically when you open it. Administrators record paid/settled separately from claim status. Money transfers happen outside the app.",
        ],
      ];
  return (
    <>
      <h1>
        {analyst
          ? t("Panduan analis", "Analyst guide")
          : t("Panduan klien", "Client guide")}
      </h1>
      {sections.map(([titleId, titleEn, bodyId, bodyEn]) => (
        <section className="panel" key={titleId}>
          <h2>{t(titleId, titleEn)}</h2>
          <p>{t(bodyId, bodyEn)}</p>
        </section>
      ))}
      <section className="panel">
        <h2>{t("Jika terjadi kendala", "Troubleshooting")}</h2>
        <p>
          {t(
            "Periksa koneksi lalu gunakan Coba lagi jika data gagal dimuat. Jika sesi berakhir, masuk kembali. Jangan membuat klaim baru untuk mengganti upload yang gagal. Periksa histori dan status sebelum mengulang tindakan yang hasilnya belum jelas.",
            "Check your connection and use Retry if data cannot load. Sign in again if your session expires. Do not create a new claim to replace a failed upload. Check history and status before repeating an action whose result is unclear.",
          )}
        </p>
        <Link to="/claims">{t("Buka daftar klaim", "Open claims")}</Link>
      </section>
    </>
  );
}
