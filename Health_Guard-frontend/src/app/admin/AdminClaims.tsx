import { useState } from "react";
import { Link, useParams } from "react-router";
import adminApi from "../api/adminClient";
import { useLocale } from "../portal/locale";
import {
  Field,
  Feedback,
  formValues,
  Pager,
  date,
  rupiah,
} from "../portal/shared";
import { statuses } from "../portal/types";
import type {
  AdminClaimDetail,
  AdminClaimSummary,
  AdminPage,
} from "./types";
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  StatusBadge,
  Summary,
  useAdminAction,
  useAdminQuery,
} from "./ui";

export function AdminClaims() {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");

  const params = new URLSearchParams({ page: String(page), sort });
  if (search) params.set("q", search);
  if (status) params.set("status", status);
  const claims = useAdminQuery<AdminPage<AdminClaimSummary>>("/claims?" + params);

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Klaim", "Claims")}
        description={t(
          "Baca dan telusuri klaim. Keputusan tetap merupakan kewenangan analis yang ditugaskan.",
          "Inspect and search claims. Decisions remain with the assigned analyst.",
        )}
      />
      <section className="panel">
        <div className="filters">
          <Field label={t("Cari klaim", "Search claims")}>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={t("ID, pasien, rumah sakit, penyakit", "ID, patient, hospital, disease")}
            />
          </Field>
          <Field label={t("Status", "Status")}>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("Semua status", "All statuses")}</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Urutan", "Sort")}>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">{t("Terbaru", "Newest")}</option>
              <option value="oldest">{t("Terlama", "Oldest")}</option>
              <option value="amount_desc">{t("Nominal terbesar", "Largest amount")}</option>
              <option value="amount_asc">{t("Nominal terkecil", "Smallest amount")}</option>
            </select>
          </Field>
        </div>

        <Feedback {...claims} retry={claims.reload} />
        {claims.loading && <SkeletonRows rows={5} />}
        {claims.data && claims.data.data.length === 0 && (
          <EmptyState title={t("Tidak ada klaim yang cocok.", "No matching claims.")} />
        )}
        {claims.data && claims.data.data.length > 0 && (
          <>
            <div className="table-wrap" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Klaim", "Claim")}</th>
                    <th scope="col">{t("Pasien", "Patient")}</th>
                    <th scope="col">{t("Rumah sakit", "Hospital")}</th>
                    <th scope="col">{t("Status", "Status")}</th>
                    <th scope="col">{t("Analis", "Analyst")}</th>
                    <th scope="col" className="num">
                      {t("Nominal", "Amount")}
                    </th>
                    <th scope="col">{t("Diajukan", "Submitted")}</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.data.data.map((claim) => (
                    <tr key={claim.id}>
                      <td>
                        <Link to={"/admin/claims/" + claim.claim_id}>
                          {claim.claim_id}
                        </Link>
                      </td>
                      <td>{claim.client_name}</td>
                      <td>{claim.provider_name}</td>
                      <td>
                        <StatusBadge status={claim.status} />
                      </td>
                      <td>{claim.assigned_analyst || "—"}</td>
                      <td className="num">{rupiah(claim.amount)}</td>
                      <td>{date(claim.date_submitted)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              label={t("Halaman klaim", "Claim pages")}
              page={page}
              last={claims.data.last_page}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}

export function AdminClaimDetail() {
  const { id } = useParams();
  const { t } = useLocale();
  const action = useAdminAction();
  const detail = useAdminQuery<AdminClaimDetail>("/claims/" + id);

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={id || t("Klaim", "Claim")}
        description={t(
          "Detail klaim, dokumen (metadata), histori, dan catatan pembayaran.",
          "Claim detail, document metadata, history and payment record.",
        )}
        actions={
          <Link className="button" to="/admin/claims">
            ← {t("Semua klaim", "All claims")}
          </Link>
        }
      />
      <Feedback {...detail} retry={detail.reload} />
      <Feedback error={action.error} />
      {detail.loading && <SkeletonRows rows={4} />}
      {detail.data && (
        <>
          <div className="detail-grid">
            <section className="panel">
              <h2>{t("Rincian", "Details")}</h2>
              <div className="summary-grid">
                <Summary label="Status" value={<StatusBadge status={detail.data.claim.status} />} />
                <Summary label={t("Pasien", "Patient")} value={detail.data.claim.client_name} />
                <Summary label={t("ID Client", "Client ID")} value={detail.data.claim.client_id || "—"} />
                <Summary label={t("Rumah sakit", "Hospital")} value={detail.data.claim.provider_name} />
                <Summary label={t("Penyakit", "Disease")} value={detail.data.claim.disease_name || "—"} />
                <Summary label={t("Jenis layanan", "Service type")} value={detail.data.claim.type} />
                <Summary label={t("Tanggal layanan", "Service date")} value={detail.data.claim.service_date || "—"} />
                <Summary label={t("Nominal", "Amount")} value={rupiah(detail.data.claim.amount)} />
                <Summary
                  label={t("Disetujui", "Approved")}
                  value={
                    detail.data.claim.approved_amount
                      ? rupiah(detail.data.claim.approved_amount)
                      : "—"
                  }
                />
                <Summary label={t("Analis", "Analyst")} value={detail.data.claim.assigned_analyst || "—"} />
                <Summary label={t("Diajukan", "Submitted")} value={date(detail.data.claim.date_submitted)} />
              </div>
              {detail.data.claim.description && (
                <>
                  <h3>{t("Deskripsi", "Description")}</h3>
                  <p className="pre-wrap">{detail.data.claim.description}</p>
                </>
              )}
              {detail.data.claim.notes && (
                <>
                  <h3>{t("Catatan analis", "Analyst notes")}</h3>
                  <blockquote>{detail.data.claim.notes}</blockquote>
                </>
              )}
              <p className="hint">
                {t(
                  "Keputusan klaim tidak dapat diubah dari portal administrator.",
                  "Claim decisions cannot be changed from the administrator portal.",
                )}
              </p>
            </section>

            <section className="panel">
              <h2>{t("Dokumen (metadata)", "Documents (metadata)")}</h2>
              {detail.data.documents.length === 0 ? (
                <EmptyState title={t("Tidak ada dokumen.", "No documents.")} />
              ) : (
                <ul className="plain-list">
                  {detail.data.documents.map((document) => (
                    <li key={document.id}>
                      <strong>{document.file_name}</strong>
                      <small>
                        {document.mime_type} ·{" "}
                        {Math.round(document.file_size / 1024)} KB ·{" "}
                        {date(document.created_at)}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
              <p className="hint">
                {t(
                  "Berkas privat tidak diunduh dari portal ini; akses dokumen tetap melalui klaim.",
                  "Private files are not downloaded from this portal; document access stays with the claim.",
                )}
              </p>
            </section>
          </div>

          <section className="panel">
            <h2>{t("Catatan pembayaran", "Payment record")}</h2>
            {detail.data.payment ? (
              <p>
                {detail.data.payment.status} · {rupiah(detail.data.payment.amount)} ·{" "}
                {detail.data.payment.reference} · {date(detail.data.payment.paid_at)}
              </p>
            ) : (
              <p>{t("Belum ada pembayaran tercatat.", "No payment recorded.")}</p>
            )}
            {["Approved", "Partially Approved"].includes(detail.data.claim.status) &&
              detail.data.payment?.status !== "settled" && (
                <form
                  className="inline-form"
                  onSubmit={(event) => {
                    const data = formValues(event);
                    void action.run(async () => {
                      await adminApi.post(
                        "/claims/" + id + "/payment",
                        data,
                      );
                      detail.reload();
                    });
                  }}
                >
                  <input
                    type="hidden"
                    name="status"
                    value={detail.data.payment ? "settled" : "paid"}
                  />
                  <Field label={t("Nominal (IDR)", "Amount (IDR)")}>
                    <input
                      name="amount"
                      type="number"
                      min=".01"
                      step=".01"
                      max={
                        detail.data.claim.approved_amount ||
                        detail.data.claim.amount
                      }
                      required
                      defaultValue={
                        detail.data.payment?.amount ||
                        detail.data.claim.approved_amount ||
                        ""
                      }
                      readOnly={!!detail.data.payment}
                    />
                  </Field>
                  <Field label={t("Referensi", "Reference")}>
                    <input
                      name="reference"
                      required
                      maxLength={100}
                      defaultValue={detail.data.payment?.reference || ""}
                      readOnly={!!detail.data.payment}
                    />
                  </Field>
                  <Field label={t("Tanggal pembayaran", "Payment date")}>
                    <input
                      type="date"
                      name="paid_at"
                      required
                      defaultValue={detail.data.payment?.paid_at?.slice(0, 10)}
                      readOnly={!!detail.data.payment}
                    />
                  </Field>
                  <button className="primary" disabled={action.busy}>
                    {detail.data.payment
                      ? t("Tandai settled", "Mark settled")
                      : t("Catat pembayaran", "Record payment")}
                  </button>
                </form>
              )}
          </section>

          <section className="panel">
            <h2>{t("Histori klaim (hanya baca)", "Claim history (read-only)")}</h2>
            {detail.data.history.length === 0 ? (
              <EmptyState title={t("Belum ada histori.", "No history yet.")} />
            ) : (
              <ol className="timeline">
                {detail.data.history.map((event) => (
                  <li key={event.id}>
                    <strong>{event.event.replaceAll("_", " ")}</strong>
                    <p>
                      {event.from_status || "—"} → {event.to_status || "—"}
                    </p>
                    {event.notes && <p>{event.notes}</p>}
                    <small>
                      {event.actor || t("Sistem / administrator", "System / administrator")} ·{" "}
                      {date(event.created_at)}
                    </small>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </>
  );
}
