import { Link, useSearchParams } from "react-router";
import { useAuth } from "../state/AuthContext";
import { useLocale } from "./locale";
import {
  Field,
  Feedback,
  Pager,
  date,
  rupiah,
  saveBlob,
  useAction,
  useQuery,
} from "./shared";
import { statuses, type ClaimPage } from "./types";
import api from "../api/client";
export function ClaimList() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const { t } = useLocale();
  const action = useAction();
  const query = useQuery<ClaimPage>("/claims?" + params.toString());
  function filter(key: string, value: string) {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    p.delete("page");
    setParams(p);
  }
  async function exportFile(xlsx: boolean) {
    const r = await api.get<string>("/claims/export?" + params.toString(), {
      responseType: "text",
    });
    if (xlsx) {
      const XLSX = await import("xlsx");
      const book = XLSX.read(r.data, { type: "string", raw: true });
      // The server streams plain decimals; keep them as numeric cells with a
      // display format so Excel does not store amounts as text.
      for (const name of book.SheetNames) {
        const sheet = book.Sheets[name];
        if (!sheet?.["!ref"]) continue;
        const range = XLSX.utils.decode_range(sheet["!ref"]);
        const amountColumns = new Map<number, string>();
        for (let c = range.s.c; c <= range.e.c; c++) {
          const title = String(
            sheet[XLSX.utils.encode_cell({ r: range.s.r, c })]?.v ?? "",
          );
          if (title.endsWith("(IDR)")) amountColumns.set(c, title);
        }
        for (let r = range.s.r + 1; r <= range.e.r; r++) {
          for (const c of amountColumns.keys()) {
            const address = XLSX.utils.encode_cell({ r, c });
            const cell = sheet[address];
            const raw = String(cell?.v ?? "").trim();
            const value = Number(
              raw.replace(/\.(?=\d{3}\b)/g, "").replace(",", "."),
            );
            if (!raw || !Number.isFinite(value)) continue;
            sheet[address] = { t: "n", v: value, z: "#,##0.00" };
          }
        }
      }
      XLSX.writeFile(book, "healthguard-claims.xlsx");
    } else
      saveBlob(
        new Blob([r.data], { type: "text/csv;charset=utf-8" }),
        "healthguard-claims.csv",
      );
  }
  return (
    <div className="claims-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("Ringkasan klaim", "Claim overview")}</p>
          <h1>{t("Daftar klaim", "Claims")}</h1>
          {user?.role === "client" && (
            <p className="claims-welcome">
              {t("Selamat datang kembali", "Welcome back")}, {user.name}.{" "}
              {t(
                "Pantau pengajuan klaim kesehatan Anda di sini.",
                "Keep track of your health claims here.",
              )}
            </p>
          )}
        </div>
        {user?.role === "client" ? (
          <Link className="button primary" to="/claims/new">
            {t("Ajukan klaim", "New claim")}{" "}
          </Link>
        ) : (
          <div className="actions">
            <button
              disabled={action.busy}
              onClick={() => void action.run(() => exportFile(false))}
            >
              CSV
            </button>
            <button
              disabled={action.busy}
              onClick={() => void action.run(() => exportFile(true))}
            >
              XLSX
            </button>
          </div>
        )}
      </header>
      <section className="stats claim-stats">
        <article>
          <span>{t("Klaim sesuai filter", "Filtered claims")}</span>
          <strong>{query.data?.stats.total ?? "—"}</strong>
        </article>
        <article>
          <span>{t("Nominal diajukan", "Submitted amount")}</span>
          <strong>{query.data ? rupiah(query.data.stats.amount) : "—"}</strong>
        </article>
        <article>
          <span>{t("Nominal disetujui", "Approved amount")}</span>
          <strong>
            {query.data ? rupiah(query.data.stats.approved_amount) : "—"}
          </strong>
        </article>
      </section>
      <div className="claims-insights">
        {query.data?.stats.by_status && (
          <section
            className="panel status-overview"
            aria-labelledby="status-overview-title"
          >
            <div className="insight-heading">
              <h2 id="status-overview-title">
                {t("Status pengajuan", "Submission status")}
              </h2>
              <span>{t("Sesuai filter aktif", "Current filters")}</span>
            </div>
            <p className="hint">
              {t(
                "Pilih status untuk menyaring daftar klaim.",
                "Select a status to filter your claims.",
              )}
            </p>
            <div className="status-breakdown">
              {statuses.map((status) => {
                const count = query.data!.stats.by_status[status] ?? 0;
                const percentage =
                  query.data!.stats.total > 0
                    ? Math.min(100, (count / query.data!.stats.total) * 100)
                    : 0;
                return (
                  <button
                    key={status}
                    type="button"
                    className="status-filter-card"
                    aria-pressed={params.get("status") === status}
                    onClick={() =>
                      filter(
                        "status",
                        params.get("status") === status ? "" : status,
                      )
                    }
                  >
                    <span className="status-filter-label">
                      <span>{status}</span>
                      <strong>{count}</strong>
                    </span>
                    <span className="status-track" aria-hidden="true">
                      <span style={{ width: percentage + "%" }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {user?.role === "client" && (
          <aside className="panel claims-help-card" aria-label={t("Bantuan pengajuan", "Submission help")}>
            <span className="help-card-icon" aria-hidden="true">
              +
            </span>
            <h2>{t("Pengajuan lebih mudah", "A simpler submission")}</h2>
            <p>
              {t(
                "Siapkan data pasien, rincian layanan, dan dokumen pendukung sebelum mengajukan klaim.",
                "Prepare the patient details, service information and supporting documents before submitting a claim.",
              )}
            </p>
            <div className="actions">
              <Link className="button" to="/guide">
                {t("Baca panduan", "Read the guide")}
              </Link>
              <Link to="/drafts">
                {t("Lanjutkan draf", "Resume a draft")}{" "}
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </aside>
        )}
      </div>
      <section className="panel filters claim-filters">
        <Field label={t("Cari klaim", "Search claims")}>
          <input
            type="search"
            placeholder={t(
              "ID, pasien, rumah sakit, penyakit",
              "ID, patient, hospital, disease",
            )}
            value={params.get("q") || ""}
            onChange={(e) => filter("q", e.target.value)}
            maxLength={255}
          />
        </Field>
        <Field label="Status">
          <select
            value={params.get("status") || ""}
            onChange={(e) => filter("status", e.target.value)}
          >
            <option value="">{t("Semua", "All")}</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label={t("Dari tanggal", "From date")}>
          <input
            type="date"
            value={params.get("date_from") || ""}
            onChange={(e) => filter("date_from", e.target.value)}
          />
        </Field>
        <Field label={t("Sampai tanggal", "To date")}>
          <input
            type="date"
            value={params.get("date_to") || ""}
            onChange={(e) => filter("date_to", e.target.value)}
          />
        </Field>
        <Field label={t("Urutan", "Sort")}>
          <select
            value={params.get("sort") || "newest"}
            onChange={(e) => filter("sort", e.target.value)}
          >
            <option value="newest">{t("Terbaru", "Newest")}</option>
            <option value="oldest">{t("Terlama", "Oldest")}</option>
            <option value="amount_asc">
              {t("Nominal naik", "Amount ascending")}
            </option>
            <option value="amount_desc">
              {t("Nominal turun", "Amount descending")}
            </option>
          </select>
        </Field>
        <button onClick={() => setParams({})}>
          {t("Reset filter", "Reset filters")}
        </button>
      </section>
      <Feedback {...query} retry={query.reload} />
      <Feedback error={action.error} />
      {query.data && (
        <section className="panel claims-table-panel">
          {user?.role === "client" && (
            <header className="claims-table-header">
              <h2>{t("Pengajuan klaim", "Claim submissions")}</h2>
              <span>
                {query.data.total}{" "}
                {t("klaim sesuai filter", "claims matching filters")}
              </span>
            </header>
          )}
          <p className="table-scroll-note">
            {t(
              "Geser tabel untuk melihat kolom lainnya",
              "Scroll the table to see more columns",
            )}
          </p>
          <div
            className="table-wrap"
            role="region"
            aria-label={t("Tabel klaim", "Claims table")}
            tabIndex={0}
          >
            <table className="claim-table">
              <caption className="sr-only">
                {t(
                  "Klaim sesuai filter aktif",
                  "Claims matching active filters",
                )}
              </caption>
              <thead>
                <tr>
                  {[
                    t("Klaim / pasien", "Claim / patient"),
                    t("ID Client", "Client ID"),
                    t("Rumah sakit / penyakit", "Hospital / disease"),
                    t("Nominal", "Amount"),
                    "Status",
                    t("Analis", "Analyst"),
                    t("Tanggal", "Submitted"),
                  ].map((s, index) => (
                    <th
                      scope="col"
                      key={s}
                      className={index === 3 ? "numeric" : undefined}
                    >
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={"/claims/" + c.claim_id}>{c.claim_id}</Link>
                      <small>{c.client_name}</small>
                    </td>
                    <td>{c.client_id || "—"}</td>
                    <td>
                      {c.provider_name}
                      <small>{c.disease_name || "—"}</small>
                    </td>
                    <td className="numeric">{rupiah(c.amount)}</td>
                    <td>
                      <span className="badge" data-status={c.status}>
                        {c.status}
                      </span>
                    </td>
                    <td>{c.assigned_analyst?.name || "—"}</td>
                    <td>{date(c.date_submitted)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {query.data.data.length === 0 && (
            <p>
              {t(
                "Tidak ada klaim sesuai filter.",
                "No claims match your filters.",
              )}
            </p>
          )}
          <Pager
            page={query.data.current_page}
            last={query.data.last_page}
            onChange={(p) => {
              const next = new URLSearchParams(params);
              next.set("page", String(p));
              setParams(next);
            }}
          />
        </section>
      )}
    </div>
  );
}

