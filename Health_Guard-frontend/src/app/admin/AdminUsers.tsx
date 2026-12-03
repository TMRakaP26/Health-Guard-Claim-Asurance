import { useState } from "react";
import adminApi from "../api/adminClient";
import { useLocale } from "../portal/locale";
import { Dialog } from "../portal/Dialog";
import {
  Feedback,
  Field,
  formValues,
  Pager,
  date,
} from "../portal/shared";
import type { AdminPage, AdminUser } from "./types";
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  useAdminAction,
  useAdminQuery,
} from "./ui";

export function AdminUsers() {
  const { t } = useLocale();
  const action = useAdminAction();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [invite, setInvite] = useState("");

  const params = new URLSearchParams({ page: String(page) });
  if (search) params.set("q", search);
  if (role) params.set("role", role);
  const users = useAdminQuery<AdminPage<AdminUser>>("/users?" + params);
  const detail = useAdminQuery<AdminUser & {
    phone: string | null;
    address: string | null;
  }>(selected ? "/users/" + selected : null);

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Akun Klien & Analis", "Client & Analyst accounts")}
        description={t(
          "Kelola akses akun biasa. Role administrator tidak dapat diberikan dari sini.",
          "Manage normal account access. The administrator role cannot be granted here.",
        )}
      />
      <Feedback error={action.error} />

      <section className="panel">
        <div className="filters">
          <Field label={t("Cari nama / email", "Search name / email")}>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={t("Kata kunci", "Keyword")}
            />
          </Field>
          <Field label={t("Peran", "Role")}>
            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("Semua peran", "All roles")}</option>
              <option value="client">{t("Klien", "Client")}</option>
              <option value="analyst">{t("Analis", "Analyst")}</option>
            </select>
          </Field>
        </div>

        <Feedback {...users} retry={users.reload} />
        {users.loading && <SkeletonRows rows={5} />}
        {users.data && users.data.data.length === 0 && (
          <EmptyState title={t("Tidak ada akun yang cocok.", "No matching accounts.")} />
        )}
        {users.data && users.data.data.length > 0 && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Akun", "Account")}</th>
                    <th scope="col">{t("Peran", "Role")}</th>
                    <th scope="col">{t("Status", "Status")}</th>
                    <th scope="col" className="num">
                      {t("Klaim", "Claims")}
                    </th>
                    <th scope="col" className="num">
                      {t("Tugas", "Assignments")}
                    </th>
                    <th scope="col">{t("Akses", "Access")}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.data.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() => setSelected(user.id)}
                        >
                          <strong>{user.name}</strong>
                        </button>
                        <small>{user.email}</small>
                      </td>
                      <td>
                        <span className="badge" data-role={user.role}>
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className="badge"
                          data-status={user.is_active ? "Approved" : "Rejected"}
                        >
                          {user.is_active
                            ? t("Aktif", "Active")
                            : t("Nonaktif", "Inactive")}
                        </span>
                      </td>
                      <td className="num">{user.claims_count ?? 0}</td>
                      <td className="num">{user.assignments_count ?? 0}</td>
                      <td>
                        <button
                          type="button"
                          disabled={action.busy}
                          onClick={() => {
                            if (
                              !window.confirm(
                                user.is_active
                                  ? t(
                                      "Nonaktifkan akun ini dan cabut semua sesi?",
                                      "Deactivate this account and revoke all sessions?",
                                    )
                                  : t("Aktifkan akun ini?", "Activate this account?"),
                              )
                            )
                              return;
                            void action.run(async () => {
                              await adminApi.patch(
                                "/users/" + user.id + "/active",
                                { is_active: !user.is_active },
                              );
                              users.reload();
                            });
                          }}
                        >
                          {user.is_active
                            ? t("Nonaktifkan", "Deactivate")
                            : t("Aktifkan", "Activate")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              label={t("Halaman pengguna", "User pages")}
              page={page}
              last={users.data.last_page}
              onChange={setPage}
            />
          </>
        )}
      </section>

      <section className="panel">
        <h2>{t("Undang analis baru", "Invite a new analyst")}</h2>
        <p className="hint">
          {t(
            "Undangan hanya membuat akun Analis. Tautan berlaku 24 jam.",
            "An invitation only creates an Analyst account. The link expires in 24 hours.",
          )}
        </p>
        <form
          className="inline-form"
          onSubmit={(event) => {
            const data = formValues(event);
            void action.run(async () => {
              const response = await adminApi.post<{ invitation_url: string }>(
                "/invitations",
                data,
              );
              setInvite(response.data.invitation_url);
              users.reload();
            });
          }}
        >
          <Field label={t("Email calon analis", "New analyst email")}>
            <input name="email" type="email" required maxLength={255} />
          </Field>
          <button className="primary" disabled={action.busy}>
            {t("Buat undangan", "Create invitation")}
          </button>
        </form>
        {invite && (
          <div role="status" className="callout">
            <p>
              {t(
                "Tautan undangan berlaku 24 jam. Sampaikan hanya kepada penerima.",
                "Invitation valid for 24 hours. Share only with the recipient.",
              )}
            </p>
            <input aria-label="Invitation link" readOnly value={invite} />
          </div>
        )}
      </section>

      {selected && (
        <Dialog
          label={t("Detail akun", "Account detail")}
          onClose={() => setSelected(null)}
        >
          <div className="panel">
            <h2>{t("Detail akun", "Account detail")}</h2>
            <Feedback {...detail} retry={detail.reload} />
            {detail.data && (
              <dl>
                <dt>{t("Nama", "Name")}</dt>
                <dd>{detail.data.name}</dd>
                <dt>Email</dt>
                <dd>{detail.data.email}</dd>
                <dt>{t("ID Client", "Client ID")}</dt>
                <dd>{detail.data.client_id || "—"}</dd>
                <dt>{t("Peran", "Role")}</dt>
                <dd>{detail.data.role}</dd>
                <dt>{t("Klaim", "Claims")}</dt>
                <dd>{detail.data.claims_count ?? 0}</dd>
                <dt>{t("Tugas", "Assignments")}</dt>
                <dd>{detail.data.assignments_count ?? 0}</dd>
                <dt>{t("Verifikasi email", "Email verified")}</dt>
                <dd>{date(detail.data.email_verified_at)}</dd>
              </dl>
            )}
            <button type="button" onClick={() => setSelected(null)}>
              {t("Tutup", "Close")}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
