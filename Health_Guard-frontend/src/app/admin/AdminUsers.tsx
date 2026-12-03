import { useState } from "react";
import { toast } from "sonner";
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

function AccountForm({
  account,
  onCancel,
  onSaved,
}: {
  account?: AdminUser;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { t } = useLocale();
  const action = useAdminAction();

  return (
    <div className="panel">
      <h2>
        {account
          ? t("Edit akun", "Edit account")
          : t("Tambah akun", "Create account")}
      </h2>
      <p className="hint">
        {t(
          "Akun hanya dapat berperan Klien atau Analis. Administrator tunggal tidak dapat dibuat dari sini.",
          "Accounts can only be Client or Analyst. The singleton administrator cannot be created here.",
        )}
      </p>
      <Feedback error={action.error} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const values = formValues(event);
          const payload = {
            ...values,
            is_active: values.is_active === "true",
          };
          void action.run(async () => {
            if (account)
              await adminApi.put("/users/" + account.id, payload);
            else await adminApi.post("/users", payload);
            toast.success(t("Akun disimpan", "Account saved"));
            onSaved();
          });
        }}
      >
        <div className="account-fields">
          <Field label={t("Nama lengkap", "Full name")}>
            <input
              name="name"
              required
              maxLength={255}
              defaultValue={account?.name}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              name="email"
              required
              maxLength={255}
              defaultValue={account?.email}
              autoComplete="off"
            />
          </Field>
          <Field label={t("Peran akun", "Account role")}>
            <select name="role" defaultValue={account?.role ?? "client"}>
              <option value="client">{t("Klien", "Client")}</option>
              <option value="analyst">{t("Analis", "Analyst")}</option>
            </select>
          </Field>
          <Field label={t("Status akun", "Account status")}>
            <select
              name="is_active"
              defaultValue={String(account?.is_active ?? true)}
            >
              <option value="true">{t("Aktif", "Active")}</option>
              <option value="false">{t("Nonaktif", "Inactive")}</option>
            </select>
          </Field>
          <Field label={t("Telepon", "Phone")}>
            <input
              name="phone"
              maxLength={30}
              defaultValue={account?.phone ?? ""}
            />
          </Field>
          <Field label={t("Tanggal lahir", "Date of birth")}>
            <input
              type="date"
              name="date_of_birth"
              max={new Date().toLocaleDateString("en-CA")}
              defaultValue={account?.date_of_birth ?? ""}
            />
          </Field>
          <Field label={t("Password", "Password")}>
            <input
              type="password"
              name="password"
              required={!account}
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
            />
            {account && (
              <small className="hint">
                {t(
                  "Kosongkan untuk mempertahankan password saat ini.",
                  "Leave empty to keep the current password.",
                )}
              </small>
            )}
          </Field>
          <Field label={t("Konfirmasi password", "Confirm password")}>
            <input
              type="password"
              name="password_confirmation"
              required={!account}
              maxLength={128}
              autoComplete="new-password"
            />
          </Field>
        </div>
        <Field label={t("Alamat", "Address")}>
          <textarea
            name="address"
            maxLength={1000}
            defaultValue={account?.address ?? ""}
          />
        </Field>
        <div className="actions">
          <button className="primary" disabled={action.busy}>
            {t("Simpan akun", "Save account")}
          </button>
          <button type="button" disabled={action.busy} onClick={onCancel}>
            {t("Batal", "Cancel")}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminUsers() {
  const { t } = useLocale();
  const action = useAdminAction();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [editor, setEditor] = useState<AdminUser | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);
  const [invite, setInvite] = useState("");
  const [inviteRole, setInviteRole] = useState("analyst");

  const params = new URLSearchParams({ page: String(page) });
  if (search) params.set("q", search);
  if (role) params.set("role", role);
  const users = useAdminQuery<AdminPage<AdminUser>>("/users?" + params);
  const detail = useAdminQuery<AdminUser>(selected ? "/users/" + selected : null);

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Akun Klien & Analis", "Client & Analyst accounts")}
        description={t(
          "Kelola akses akun biasa. Role administrator tidak dapat diberikan dari sini.",
          "Manage normal account access. The administrator role cannot be granted here.",
        )}
        actions={
          <button
            type="button"
            className="admin-primary"
            onClick={() => setEditor("new")}
          >
            {t("Tambah akun", "Create account")}
          </button>
        }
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
            <div className="table-wrap" tabIndex={0}>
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
                        <div className="table-actions">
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
                          <button
                            type="button"
                            disabled={action.busy}
                            aria-label={t("Edit akun ", "Edit account ") + user.name}
                            onClick={() => setEditor(user)}
                          >
                            {t("Edit", "Edit")}
                          </button>
                          <button
                            type="button"
                            disabled={action.busy}
                            aria-label={t("Hapus akun ", "Delete account ") + user.name}
                            onClick={() => setDeleting(user)}
                          >
                            {t("Hapus", "Delete")}
                          </button>
                        </div>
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
        <h2>{t("Undang akun baru", "Invite a new account")}</h2>
        <p className="hint">
          {t(
            "Undangan hanya membuat akun Klien atau Analis. Tautan berlaku 24 jam.",
            "An invitation only creates a Client or Analyst account. The link expires in 24 hours.",
          )}
        </p>
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            const data = formValues(event);
            void action.run(async () => {
              const response = await adminApi.post<{ invitation_url: string }>(
                "/invitations",
                { ...data, role: inviteRole },
              );
              setInvite(response.data.invitation_url);
              users.reload();
            });
          }}
        >
          <Field label={t("Peran undangan", "Invitation role")}>
            <select
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value)}
            >
              <option value="analyst">{t("Analis", "Analyst")}</option>
              <option value="client">{t("Klien", "Client")}</option>
            </select>
          </Field>
          <Field label={t("Email penerima undangan", "Invitation email")}>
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

      {editor && (
        <Dialog
          label={t("Form akun", "Account form")}
          onClose={() => {
            if (!action.busy) setEditor(null);
          }}
        >
          <AccountForm
            key={editor === "new" ? "new" : editor.id}
            account={editor === "new" ? undefined : editor}
            onCancel={() => setEditor(null)}
            onSaved={() => {
              setEditor(null);
              users.reload();
            }}
          />
        </Dialog>
      )}

      {deleting && (
        <Dialog
          label={t("Hapus akun", "Delete account")}
          onClose={() => {
            if (!action.busy) setDeleting(null);
          }}
        >
          <div className="panel">
            <h2>{t("Hapus akun", "Delete account")}</h2>
            <p>
              {deleting.name} · {deleting.email}
            </p>
            <p>
              {t(
                "Akun akan dihapus dan sesi login dicabut. Akun dengan riwayat klaim atau penugasan harus dinonaktifkan atau diproses melalui permintaan penghapusan.",
                "The account will be deleted and its sessions revoked. Accounts with claims or assignments must be deactivated or handled through a deletion request.",
              )}
            </p>
            <Feedback error={action.error} />
            <div className="actions">
              <button
                type="button"
                autoFocus
                disabled={action.busy}
                onClick={() => setDeleting(null)}
              >
                {t("Batal", "Cancel")}
              </button>
              <button
                type="button"
                className="admin-primary"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await adminApi.delete("/users/" + deleting.id, {
                      data: { confirm: true },
                    });
                    if (selected === deleting.id) setSelected(null);
                    setDeleting(null);
                    users.reload();
                    toast.success(t("Akun dihapus", "Account deleted"));
                  })
                }
              >
                {t("Konfirmasi hapus", "Confirm deletion")}
              </button>
            </div>
          </div>
        </Dialog>
      )}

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
                <dt>{t("Telepon", "Phone")}</dt>
                <dd>{detail.data.phone || "—"}</dd>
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
