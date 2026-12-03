import { useState } from "react";
import { useLocale } from "./locale";
import { Feedback, Field, rupiah, saveBlob, useQuery } from "./shared";

interface Group {
  label: string;
  count: number;
  amount: string;
}

interface AnalyticsData {
  total: number;
  approved: number;
  approval_rate: number;
  average_decision_hours: number | null;
  by_status: Group[];
  by_provider: Group[];
  by_disease: Group[];
  by_type: Group[];
}

/**
 * Analyst analytics. Administration moved to the dedicated /admin portal, so
 * this page is never reachable with an administrator session.
 */
export function Analytics() {
  const { t } = useLocale();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const params = new URLSearchParams();
  if (from) params.set("date_from", from);
  if (to) params.set("date_to", to);
  const query = useQuery<AnalyticsData>("/analytics?" + params);

  return (
    <>
      <header className="page-header">
        <div className="page-heading">
          <span className="eyebrow">{t("Operasional", "Operations")}</span>
          <h1>{t("Analitik klaim", "Claims analytics")}</h1>
          <p className="lede">
            {t(
              "Tingkat persetujuan, waktu keputusan, dan sebaran klaim pada rentang tanggal yang dipilih.",
              "Approval rate, decision time and claim distribution for the selected date range.",
            )}
          </p>
        </div>
        <button
          className="button"
          disabled={!query.data}
          onClick={() => {
            if (!query.data) return;
            const rows: (string | number)[][] = [
              ["Metric", "Group", "Count", "Amount IDR"],
              ["summary", "total", query.data.total, ""],
              ["summary", "approval_rate_percent", query.data.approval_rate, ""],
              [
                "summary",
                "average_decision_hours",
                query.data.average_decision_hours ?? "",
                "",
              ],
            ];
            for (const key of [
              "by_status",
              "by_provider",
              "by_disease",
              "by_type",
            ] as const)
              for (const group of query.data[key])
                rows.push([key, group.label, group.count, group.amount]);
            const csv = rows
              .map((row) =>
                row
                  .map((value) => {
                    const text = String(value);
                    return (
                      '"' +
                      (/^[=+@\-\t\r\n]/.test(text) ? "'" : "") +
                      text.replaceAll('"', '""') +
                      '"'
                    );
                  })
                  .join(","),
              )
              .join("\r\n");
            saveBlob(
              new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
              "healthguard-analytics.csv",
            );
          }}
        >
          {t("Ekspor laporan CSV", "Export CSV report")}
        </button>
      </header>

      <section className="panel filters" aria-label={t("Rentang tanggal", "Date range")}>
        <Field label={t("Dari tanggal", "From date")}>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label={t("Sampai tanggal", "To date")}>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </section>
      <Feedback {...query} retry={query.reload} />
      {query.data && (
        <>
          <section className="stats">
            <article>
              <span>Total</span>
              <strong>{query.data.total}</strong>
            </article>
            <article>
              <span>{t("Tingkat persetujuan", "Approval rate")}</span>
              <strong>{query.data.approval_rate}%</strong>
            </article>
            <article>
              <span>{t("Rata-rata jam keputusan", "Average decision hours")}</span>
              <strong>{query.data.average_decision_hours ?? "—"}</strong>
            </article>
          </section>
          {(["by_status", "by_provider", "by_disease", "by_type"] as const).map(
            (key) => (
              <section className="panel" key={key}>
                <h2>
                  {
                    {
                      by_status: "Status",
                      by_provider: t("Rumah sakit", "Hospital"),
                      by_disease: t("Penyakit", "Disease"),
                      by_type: t("Jenis layanan", "Service type"),
                    }[key]
                  }
                </h2>
                <div className="table-wrap" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{t("Kelompok", "Group")}</th>
                        <th scope="col" className="num">
                          {t("Jumlah", "Count")}
                        </th>
                        <th scope="col" className="num">
                          {t("Nominal", "Amount")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {query.data?.[key].map((group) => (
                        <tr key={group.label}>
                          <td>{group.label}</td>
                          <td className="num">{group.count}</td>
                          <td className="num">{rupiah(group.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ),
          )}
        </>
      )}
    </>
  );
}
