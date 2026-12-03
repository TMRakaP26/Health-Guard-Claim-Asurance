import { useState } from "react";
import { Link, useNavigate } from "react-router";
import adminApi from "../api/adminClient";
import { useLocale } from "../portal/locale";
import { useAdminAuth as useAdminSession } from "../state/AdminAuthContext";
import {
  Field,
  Feedback,
  formValues,
  Pager,
  date,
  rupiah,
} from "../portal/shared";
import type {
  AdminAuditEntry,
  AdminDeletionRequest,
  AdminDocument,
  AdminNotificationEntry,
  AdminPage,
  AdminPayment,
  AdminSettings as SettingsData,
} from "./types";
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  StatusBadge,
  useAdminAction,
  useAdminQuery,
} from "./ui";

export function AdminDocuments() {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const query = useAdminQuery<AdminPage<AdminDocument>>(
    "/claim-documents?page=" + page,
  );

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Dokumen klaim", "Claim documents")}
        description={t(
          "Metadata dokumen saja. Isi berkas tetap hanya dapat diakses melalui klaim.",
          "Document metadata only. File contents remain accessible through the claim only.",
        )}
      />
      <section className="panel">
        <Feedback {...query} retry={query.reload} />
        {query.loading && <SkeletonRows rows={5} />}
        {query.data && query.data.data.length === 0 && (
          <EmptyState title={t("Belum ada dokumen.", "No documents yet.")} />
        )}
        {query.data && query.data.data.length > 0 && (
          <>
            <div className="table-wrap" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Berkas", "File")}</th>
                    <th scope="col">{t("Klaim", "Claim")}</th>
                    <th scope="col">MIME</th>
                    <th scope="col" className="num">
                      {t("Ukuran", "Size")}
                    </th>
                    <th scope="col">{t("Diunggah", "Uploaded")}</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.data.map((document) => (
                    <tr key={document.id}>
                      <td>{document.file_name}</td>
                      <td>
                        {document.claim_id ? (
                          <Link to={"/admin/claims/" + document.claim_id}>
                            {document.claim_id}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>{document.mime_type}</td>
                      <td className="num">
                        {Math.round(document.file_size / 1024)} KB
                      </td>
                      <td>{date(document.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              label={t("Halaman dokumen", "Document pages")}
              page={page}
              last={query.data.last_page}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}

export function AdminPayments() {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const query = useAdminQuery<AdminPage<AdminPayment>>(
    "/payments?page=" + page + (status ? "&status=" + status : ""),
  );

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Pembayaran", "Payments")}
        description={t(
          "Catatan pembayaran yang sudah direkam. Pencatatan dilakukan dari detail klaim.",
          "Recorded payments. New records are entered from claim detail.",
        )}
      />
      <section className="panel">
        <Field label={t("Status", "Status")}>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("Semua status", "All statuses")}</option>
            <option value="paid">paid</option>
            <option value="settled">settled</option>
          </select>
        </Field>
        <Feedback {...query} retry={query.reload} />
        {query.loading && <SkeletonRows rows={4} />}
        {query.data && query.data.data.length === 0 && (
          <EmptyState title={t("Belum ada pembayaran.", "No payments yet.")} />
        )}
        {query.data && query.data.data.length > 0 && (
          <>
            <div className="table-wrap" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Klaim", "Claim")}</th>
                    <th scope="col">{t("Status", "Status")}</th>
                    <th scope="col" className="num">
                      {t("Nominal", "Amount")}
                    </th>
                    <th scope="col">{t("Referensi", "Reference")}</th>
                    <th scope="col">{t("Dibayar", "Paid")}</th>
                    <th scope="col">{t("Settled", "Settled")}</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.data.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        {payment.claim_id ? (
                          <Link to={"/admin/claims/" + payment.claim_id}>
                            {payment.claim_id}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span className="badge" data-status={payment.status}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="num">{rupiah(payment.amount)}</td>
                      <td>{payment.reference}</td>
                      <td>{date(payment.paid_at)}</td>
                      <td>{date(payment.settled_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              label={t("Halaman pembayaran", "Payment pages")}
              page={page}
              last={query.data.last_page}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}

export function AdminNotifications() {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const query = useAdminQuery<AdminPage<AdminNotificationEntry>>(
    "/notifications?page=" + page,
  );

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Notifikasi", "Notifications")}
        description={t(
          "Notifikasi dibuat oleh sistem dan hanya dapat dibaca di portal ini.",
          "Notifications are system-generated and read-only in this portal.",
        )}
      />
      <section className="panel">
        <Feedback {...query} retry={query.reload} />
        {query.loading && <SkeletonRows rows={4} />}
        {query.data && query.data.data.length === 0 && (
          <EmptyState title={t("Belum ada notifikasi.", "No notifications yet.")} />
        )}
        {query.data?.data.map((notification) => (
          <article className="message" key={notification.id}>
            <strong>{notification.title}</strong>
            <p>{notification.body}</p>
            <small>
              {notification.claim_id || "—"} · {notification.type} ·{" "}
              {date(notification.created_at)}
            </small>
          </article>
        ))}
        {query.data && (
          <Pager
            label={t("Halaman notifikasi", "Notification pages")}
            page={page}
            last={query.data.last_page}
            onChange={setPage}
          />
        )}
      </section>
    </>
  );
}

export function AdminAuditLogs() {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const query = useAdminQuery<AdminPage<AdminAuditEntry>>(
    "/audit-logs?page=" + page + (action ? "&action=" + encodeURIComponent(action) : ""),
  );

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Log audit", "Audit log")}
        description={t(
          "Catatan tindakan administrator. Log tidak dapat diubah atau dihapus dari portal.",
          "Administrator action log. Entries cannot be edited or deleted from the portal.",
        )}
      />
      <section className="panel">
        <Field label={t("Saring tindakan", "Filter action")}>
          <input
            type="search"
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
            placeholder="catalog.updated"
          />
        </Field>
        <Feedback {...query} retry={query.reload} />
        {query.loading && <SkeletonRows rows={5} />}
        {query.data && query.data.data.length === 0 && (
          <EmptyState title={t("Belum ada catatan audit.", "No audit entries yet.")} />
        )}
        {query.data && query.data.data.length > 0 && (
          <>
            <div className="table-wrap" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Waktu", "Time")}</th>
                    <th scope="col">{t("Administrator", "Administrator")}</th>
                    <th scope="col">{t("Tindakan", "Action")}</th>
                    <th scope="col">{t("Target", "Target")}</th>
                    <th scope="col">{t("Hasil", "Outcome")}</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.data.map((entry) => (
                    <tr key={entry.id}>
                      <td>{date(entry.created_at)}</td>
                      <td>{entry.administrator || "—"}</td>
                      <td>{entry.action}</td>
                      <td>
                        {entry.target_type || "—"}
                        {entry.target_id ? " #" + entry.target_id : ""}
                      </td>
                      <td>
                        <span className="badge" data-status={entry.outcome}>
                          {entry.outcome}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              label={t("Halaman audit", "Audit pages")}
              page={page}
              last={query.data.last_page}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}

export function AdminRetention() {
  const { t } = useLocale();
  const action = useAdminAction();
  const [page, setPage] = useState(1);
  const query = useAdminQuery<AdminPage<AdminDeletionRequest>>(
    "/deletion-requests?page=" + page,
  );

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Retensi data", "Data retention")}
        description={t(
          "Tinjau permintaan penghapusan data klien. Kebijakan retensi harus aktif untuk menyetujui.",
          "Review client deletion requests. The retention policy must be enabled to approve.",
        )}
      />
      <Feedback error={action.error} />
      <section className="panel">
        <Feedback {...query} retry={query.reload} />
        {query.loading && <SkeletonRows rows={3} />}
        {query.data && query.data.data.length === 0 && (
          <EmptyState title={t("Belum ada permintaan.", "No requests yet.")} />
        )}
        {query.data?.data.map((request) => (
          <article className="message" key={request.id}>
            <p>
              #{request.id} · {t("Pengguna", "User")} #{request.user_id || "—"} ·{" "}
              <StatusBadge status={request.status} />
            </p>
            <p>{request.reason || "—"}</p>
            {request.review_notes && <p>{request.review_notes}</p>}
            {request.status === "pending" && (
              <form
                className="inline-form"
                onSubmit={(event) => {
                  const data = formValues(event);
                  if (
                    !window.confirm(
                      t(
                        "Simpan keputusan retensi? Persetujuan menghapus data sesuai kebijakan.",
                        "Save the retention decision? Approval deletes data under policy.",
                      ),
                    )
                  )
                    return;
                  void action.run(async () => {
                    await adminApi.patch("/deletion-requests/" + request.id, {
                      ...data,
                      confirm: true,
                    });
                    query.reload();
                  });
                }}
              >
                <Field label={t("Keputusan", "Decision")}>
                  <select name="status">
                    <option value="rejected">{t("Tolak", "Reject")}</option>
                    <option value="approved">{t("Setujui", "Approve")}</option>
                  </select>
                </Field>
                <Field label={t("Catatan", "Notes")}>
                  <textarea name="review_notes" required maxLength={2000} />
                </Field>
                <button disabled={action.busy}>{t("Simpan", "Save")}</button>
              </form>
            )}
          </article>
        ))}
        {query.data && (
          <Pager
            label={t("Halaman permintaan penghapusan", "Deletion request pages")}
            page={page}
            last={query.data.last_page}
            onChange={setPage}
          />
        )}
      </section>
    </>
  );
}

export function AdminSettings() {
  const { t } = useLocale();
  const action = useAdminAction();
  const navigate = useNavigate();
  const { logout } = useAdminSession();
  const query = useAdminQuery<SettingsData>("/settings");

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Pengaturan sistem", "System settings")}
        description={t(
          "Konfigurasi hanya baca. Perubahan dilakukan melalui environment dan redeploy.",
          "Configuration is read-only. Changes are made through environment variables and a redeploy.",
        )}
      />
      <Feedback {...query} retry={query.reload} />
      <Feedback error={action.error} />
      {query.loading && <SkeletonRows rows={3} />}
      {query.data && (
        <>
          <section className="panel">
            <h2>{t("Kebijakan aktif", "Active policy")}</h2>
            <div className="summary-grid">
              <div className="summary-item">
                <span>{t("Batas nominal", "Amount limit")}</span>
                <strong>{rupiah(query.data.max_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>SLA (jam)</span>
                <strong>{query.data.sla_hours}</strong>
              </div>
              <div className="summary-item">
                <span>{t("Retensi (hari)", "Retention (days)")}</span>
                <strong>{query.data.retention_days || "—"}</strong>
              </div>
              <div className="summary-item">
                <span>Frontend URL</span>
                <strong>{query.data.frontend_url}</strong>
              </div>
            </div>
            <h3>Feature flags</h3>
            <ul className="plain-list">
              {Object.entries(query.data.features).map(([name, enabled]) => (
                <li key={name}>
                  <strong>{name}</strong>
                  <small>{enabled ? "enabled" : "disabled"}</small>
                </li>
              ))}
            </ul>
            <p className="hint">{query.data.note}</p>
          </section>

          <section className="panel">
            <h2>{t("Ganti kata sandi administrator", "Change administrator password")}</h2>
            <p className="hint">
              {t(
                "Membutuhkan kata sandi saat ini. Semua sesi administrator akan dicabut.",
                "Requires the current password. Every administrator session will be revoked.",
              )}
            </p>
            <form
              className="form-grid"
              onSubmit={(event) => {
                const data = formValues(event);
                void action.run(async () => {
                  await adminApi.post("/password", data);
                  await logout();
                  navigate("/admin/login?changed=1", { replace: true });
                });
              }}
            >
              <Field label={t("Kata sandi saat ini", "Current password")}>
                <input
                  name="current_password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </Field>
              <Field label={t("Kata sandi baru", "New password")}>
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </Field>
              <Field label={t("Konfirmasi kata sandi baru", "Confirm new password")}>
                <input
                  name="password_confirmation"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </Field>
              <button className="primary" disabled={action.busy}>
                {t("Simpan kata sandi", "Save password")}
              </button>
            </form>
          </section>
        </>
      )}
    </>
  );
}

