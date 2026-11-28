import { useState } from "react";
import { toast } from "sonner";
import api from "../api/client";
import { useLocale } from "./locale";
import { Field, Feedback, formValues, useAction } from "./shared";
import type { User } from "./types";

export function AccountEditor({
  account,
  onSaved,
  onCancel,
}: {
  account?: User;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const action = useAction();
  const [role, setRole] = useState(account?.role || "client");
  return (
    <section
      className="account-editor"
      aria-label={t("Form akun", "Account form")}
    >
      <h3>
        {account
          ? t("Edit akun", "Edit account")
          : t("Tambah akun", "Create account")}
      </h3>
      <Feedback error={action.error} />
      <form
        onSubmit={(event) => {
          const values = formValues(event);
          void action.run(async () => {
            const data = { ...values, is_active: values.is_active === "true" };
            if (account) await api.put("/admin/users/" + account.id, data);
            else await api.post("/admin/users", data);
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
            <select
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value as User["role"])}
            >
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
              defaultValue={account?.phone || ""}
            />
          </Field>
          <Field label={t("Tanggal lahir", "Date of birth")}>
            <input
              type="date"
              name="date_of_birth"
              max={new Date().toLocaleDateString("en-CA")}
              defaultValue={account?.date_of_birth || ""}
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
              <small>
                {t(
                  "Kosongkan untuk mempertahankan password saat ini",
                  "Leave empty to keep the current password",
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
            defaultValue={account?.address || ""}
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
    </section>
  );
}
