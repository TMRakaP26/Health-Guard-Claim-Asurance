import { Link } from "react-router";
import { Feedback, date, rupiah } from "../portal/shared";
import { useLocale } from "../portal/locale";
import type { AdminOverviewData } from "./types";
import { EmptyState, PageHeader, SkeletonRows, StatusBadge, useAdminQuery } from "./ui";

export function AdminOverview() {
  const { t } = useLocale();
  const query = useAdminQuery<AdminOverviewData>("/overview");
  const data = query.data;
  const settled = data?.payments
    .filter((row) => row.status === "settled")
    .reduce((total, row) => total + Number(row.amount || 0), 0);

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Ikhtisar operasional", "Operational overview")}
        description={t(
          "Ringkasan klaim, pembayaran, dan aktivitas terbaru dari data backend.",
          "A summary of claims, payments and recent activity from backend data.",
        )}
        actions={
          <Link className="button primary" to="/admin/claims">
            {t("Buka daftar klaim", "Open claim list")}
          </Link>
        }
      />
      <Feedback {...query} retry={query.reload} />
      {query.loading && !data && <SkeletonRows rows={3} />}
      {data && (
        <>
          <section className="stats" aria-label={t("Ringkasan", "Summary")}>
            <article>
              <span>{t("Total klaim", "Total claims")}</span>
              <strong>{data.claims.total}</strong>
              <small>{rupiah(data.claims.amount)}</small>
            </article>
            <article>
              <span>{t("Pending melewati SLA", "Pending past SLA")}</span>
              <strong>{data.claims.pending_overdue}</strong>
              <small>{t("Perlu tindakan analis", "Needs analyst action")}</small>
            </article>
            <article>
              <span>{t("Belum ditugaskan", "Unassigned")}</span>
              <strong>{data.claims.unassigned}</strong>
              <small>{t("Klaim Pending tanpa analis", "Pending claims without an analyst")}</small>
            </article>
            <article>
              <span>{t("Pembayaran settled", "Settled payments")}</span>
              <strong>{rupiah(settled || 0)}</strong>
              <small>{t("Nilai catatan pembayaran", "Recorded payment value")}</small>
            </article>
          </section>

          <div className="detail-grid">
            <section className="panel">
              <h2>{t("Distribusi status", "Status distribution")}</h2>
              {data.claims.by_status.length === 0 ? (
                <EmptyState title={t("Belum ada klaim.", "No claims yet.")} />
              ) : (
                <div className="table-wrap" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{t("Status", "Status")}</th>
                        <th scope="col" className="num">
                          {t("Jumlah", "Count")}
                        </th>
                        <th scope="col" className="num">
                          {t("Nominal", "Amount")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.claims.by_status.map((row) => (
                        <tr key={row.status}>
                          <td>
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="num">{row.count}</td>
                          <td className="num">{rupiah(row.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="panel">
              <h2>{t("Akun & pembayaran", "Accounts & payments")}</h2>
              <dl>
                {data.accounts.map((row) => (
                  <div key={row.role}>
                    <dt>{row.role === "client" ? t("Klien", "Client") : t("Analis", "Analyst")}</dt>
                    <dd>{row.count}</dd>
                  </div>
                ))}
                {data.payments.map((row) => (
                  <div key={row.status}>
                    <dt>{row.status}</dt>
                    <dd>
                      {row.count} · {rupiah(row.amount)}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="hint">
                {t(
                  "Tidak ada data medis sensitif di halaman ini.",
                  "No sensitive medical data is shown on this page.",
                )}
              </p>
            </section>
          </div>

          <section className="panel">
            <h2>{t("Klaim terbaru", "Recent claims")}</h2>
            {data.recent_claims.length === 0 ? (
              <EmptyState title={t("Belum ada klaim.", "No claims yet.")} />
            ) : (
              <div className="table-wrap" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t("Klaim", "Claim")}</th>
                      <th scope="col">{t("Pasien", "Patient")}</th>
                      <th scope="col">{t("Status", "Status")}</th>
                      <th scope="col" className="num">
                        {t("Nominal", "Amount")}
                      </th>
                      <th scope="col">{t("Diajukan", "Submitted")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_claims.map((claim) => (
                      <tr key={claim.id}>
                        <td>
                          <Link to={"/admin/claims/" + claim.claim_id}>{claim.claim_id}</Link>
                        </td>
                        <td>{claim.client_name}</td>
                        <td>
                          <StatusBadge status={claim.status} />
                        </td>
                        <td className="num">{rupiah(claim.amount)}</td>
                        <td>{date(claim.date_submitted)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <h2>{t("Aktivitas terbaru", "Recent activity")}</h2>
            {data.recent_activity.length === 0 ? (
              <EmptyState title={t("Belum ada aktivitas.", "No activity yet.")} />
            ) : (
              <ol className="timeline">
                {data.recent_activity.map((event) => (
                  <li key={event.id}>
                    <strong>{event.event.replaceAll("_", " ")}</strong>
                    <p>
                      {event.claim_id || "—"} · {event.from_status || "—"} →{" "}
                      {event.to_status || "—"}
                    </p>
                    <small>{date(event.created_at)}</small>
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
