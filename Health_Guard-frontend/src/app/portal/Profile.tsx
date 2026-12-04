import "../../styles/profile.css";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import api from "../api/client";
import { useAuth } from "../state/AuthContext";
import { useLocale } from "./locale";
import { Feedback, Field, formValues, useAction, useQuery } from "./shared";
import type { Page } from "./types";
export interface Deletion {
  id: number;
  user_id: number | null;
  status: string;
  reason: string | null;
  review_notes: string | null;
  created_at: string;
}
export function Profile() {
  const { user, refreshUser } = useAuth();
  const { t } = useLocale();
  const action = useAction();
  const deletions = useQuery<Page<Deletion>>("/deletion-requests");
  const [setup, setSetup] = useState<{ secret: string; uri: string }>();
  const [codes, setCodes] = useState<string[]>();
  const [section, setSection] = useState("personal-details");
  const [photo, setPhoto] = useState<File>();
  const [preview, setPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  if (!user) return null;
  return (
    <div className="profile-page">
      <h1>{t("Profil & keamanan", "Profile & security")}</h1>
      <p className="profile-intro">
        {t(
          "Kelola identitas, informasi pribadi, dan keamanan akun Anda.",
          "Manage your identity, personal information, and account security.",
        )}
      </p>
      <section
        className="profile-hero"
        aria-label={t("Ringkasan profil", "Profile overview")}
      >
        <div className="profile-portrait" aria-hidden="true">
          {user.profile_photo ? (
            <img src={"/storage/" + user.profile_photo} alt="" />
          ) : (
            user.name.trim().charAt(0).toUpperCase()
          )}
        </div>
        <div className="profile-identity">
          <span className="profile-role">
            {user.role === "client"
              ? t("Akun klien", "Client account")
              : user.role === "analyst"
                ? t("Akun analis", "Analyst account")
                : t("Administrator", "Administrator")}
          </span>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
      </section>
      <nav
        className="profile-shortcuts"
        aria-label={t("Bagian profil", "Profile sections")}
      >
        {[
          ["personal-details", t("Data pribadi", "Personal details")],
          ["account-security", t("Keamanan akun", "Account security")],
          ["account-preferences", t("Pengelolaan akun", "Account management")],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={section === id}
            aria-controls={id}
            onClick={() => setSection(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="profile-layout">
        <aside
          className="profile-sidebar"
          aria-label={t("Identitas akun", "Account identity")}
        >
          <section className="panel profile-photo-card">
            <h2>{t("Foto & identitas", "Photo & identity")}</h2>
            <p>
              {t(
                "Gunakan foto agar akun Anda mudah dikenali.",
                "Add a photo to make your account recognizable.",
              )}
            </p>
            {(preview || user.profile_photo) && (
              <img
                className="avatar"
                src={preview || "/storage/" + user.profile_photo}
                alt={t("Foto profil", "Profile photo")}
              />
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const data = new FormData(form);
                void action.run(async () => {
                  await api.post("/user/photo", data);
                  await refreshUser();
                  setPhoto(undefined);
                  form.reset();
                  toast.success(
                    t("Foto profil diperbarui", "Profile photo updated"),
                  );
                });
              }}
            >
              <Field
                label={t(
                  "Foto JPG/PNG, maksimal 2 MB",
                  "JPG/PNG photo, maximum 2 MB",
                )}
              >
                <input
                  name="photo"
                  type="file"
                  required
                  accept=".jpg,.jpeg,.png"
                  aria-invalid={!!photoError}
                  aria-describedby={
                    photoError ? "profile-photo-error" : undefined
                  }
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    setPhotoError("");
                    setPhoto(undefined);
                    if (!file) return;
                    if (
                      !["image/jpeg", "image/png"].includes(file.type) ||
                      file.size > 2 * 1024 * 1024
                    ) {
                      setPhotoError(
                        t(
                          "Pilih foto JPG atau PNG dengan ukuran maksimal 2 MB.",
                          "Choose a JPG or PNG photo up to 2 MB.",
                        ),
                      );
                      event.currentTarget.value = "";
                      return;
                    }
                    setPhoto(file);
                  }}
                />
              </Field>
              {photoError && (
                <p id="profile-photo-error" role="alert">
                  {photoError}
                </p>
              )}
              {preview && (
                <p className="photo-preview-note">
                  {t(
                    "Pratinjau foto baru. Unggah untuk menyimpan.",
                    "New photo preview. Upload to save.",
                  )}
                </p>
              )}
              <button className="primary" disabled={action.busy || !photo}>
                {t("Unggah foto", "Upload photo")}
              </button>
              <button
                type="button"
                disabled={action.busy || !user.profile_photo}
                onClick={() =>
                  void action.run(async () => {
                    await api.delete("/user/photo");
                    await refreshUser();
                  })
                }
              >
                {t("Hapus foto", "Remove photo")}
              </button>
            </form>
            <Field
              label={
                user.role === "client"
                  ? t("ID Client", "Client ID")
                  : user.role === "analyst"
                    ? t("ID Analyst", "Analyst ID")
                    : t("ID User", "User ID")
              }
            >
              <input
                className="account-id"
                readOnly
                aria-readonly="true"
                value={
                  user.role === "client"
                    ? user.client_id || "CL-" + String(user.id).padStart(6, "0")
                    : user.role === "analyst"
                      ? user.analyst_id ||
                        "AN-" + String(user.id).padStart(6, "0")
                      : user.user_id ||
                        "USR-" + String(user.id).padStart(6, "0")
                }
              />
              <small>
                {t(
                  "ID dibuat otomatis dan tidak dapat diedit.",
                  "This ID is generated automatically and cannot be edited.",
                )}
              </small>
            </Field>
          </section>
          <div className="profile-tip">
            <strong>
              {t("Profil selalu terkini", "Keep your profile up to date")}
            </strong>
            <p>
              {user.role === "client"
                ? t(
                    "Pastikan informasi kontak sesuai agar proses komunikasi klaim berjalan lancar.",
                    "Keep your contact details current for smooth claim communication.",
                  )
                : t(
                    "Gunakan identitas dan kontak yang sesuai untuk mendukung koordinasi peninjauan klaim.",
                    "Keep your identity and contact details current to support claim review coordination.",
                  )}
            </p>
          </div>
        </aside>
        <div className="profile-sections">
          <Feedback error={action.error} />
          <section
            className="panel"
            id="personal-details"
            hidden={section !== "personal-details"}
          >
            <h2>{t("Data pribadi", "Personal details")}</h2>
            <p className="profile-section-description">
              {t(
                "Lengkapi informasi dasar dan kontak yang dapat dihubungi.",
                "Update your personal information and contact details.",
              )}
            </p>
            <form
              onSubmit={(e) => {
                const data = formValues(e);
                void action.run(async () => {
                  await api.put("/user", data);
                  await refreshUser();
                  toast.success(t("Profil disimpan", "Profile saved"));
                });
              }}
            >
              <div className="profile-fields">
                {(
                  [
                    "name",
                    "email",
                    "username",
                    "phone",
                    "date_of_birth",
                    "address",
                  ] as const
                ).map((key) => (
                  <Field
                    key={key}
                    label={
                      {
                        name: t("Nama", "Name"),
                        email: "Email",
                        username: "Username",
                        phone: t("Telepon", "Phone"),
                        date_of_birth: t("Tanggal lahir", "Date of birth"),
                        address: t("Alamat", "Address"),
                      }[key]
                    }
                  >
                    <input
                      name={key}
                      type={
                        key === "email"
                          ? "email"
                          : key === "date_of_birth"
                            ? "date"
                            : key === "phone"
                              ? "tel"
                              : "text"
                      }
                      autoComplete={
                        {
                          name: "name",
                          email: "email",
                          username: "username",
                          phone: "tel",
                          date_of_birth: "bday",
                          address: "street-address",
                        }[key]
                      }
                      defaultValue={user[key] || ""}
                      required={key === "name" || key === "email"}
                    />
                  </Field>
                ))}
              </div>
              <button className="primary" disabled={action.busy}>
                {action.busy
                  ? t("Menyimpan...", "Saving...")
                  : t("Simpan profil", "Save profile")}
              </button>
            </form>
          </section>
          <div id="account-security" hidden={section !== "account-security"}>
            <section className="panel">
              <h2>{t("Password & sesi", "Password & sessions")}</h2>
              <p className="profile-section-description">
                {t(
                  "Lindungi akun dengan password yang kuat dan kelola akses perangkat.",
                  "Protect your account with a strong password and manage device access.",
                )}
              </p>
              <form
                onSubmit={(e) => {
                  const data = formValues(e);
                  void action.run(async () => {
                    await api.put("/user", data);
                  });
                }}
              >
                <Field label={t("Password saat ini", "Current password")}>
                  <input
                    name="current_password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </Field>
                <Field label={t("Password baru", "New password")}>
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    required
                  />
                </Field>
                <Field label={t("Konfirmasi password", "Confirm password")}>
                  <input
                    name="password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    required
                  />
                </Field>
                <p>
                  {t(
                    "Perubahan password mengakhiri semua sesi.",
                    "Changing your password ends all sessions.",
                  )}
                </p>
                <button className="primary" disabled={action.busy}>
                  {t("Ubah password", "Change password")}
                </button>
              </form>
              <button
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api.post("/logout-all");
                    localStorage.removeItem("auth_token");
                    window.location.assign("/");
                  })
                }
              >
                {t("Keluar dari semua perangkat", "Sign out all devices")}
              </button>
            </section>
            {user.role !== "client" && (
              <section className="panel">
                <h2>
                  {t("Autentikasi dua faktor", "Two-factor authentication")}
                </h2>
                <p>
                  {user.two_factor_enabled
                    ? t("Aktif", "Enabled")
                    : t("Belum aktif", "Disabled")}
                </p>
                {!user.two_factor_enabled && !setup && (
                  <form
                    onSubmit={(e) => {
                      const data = formValues(e);
                      void action.run(async () => {
                        const r = await api.post<{
                          secret: string;
                          uri: string;
                        }>("/two-factor/setup", data);
                        setSetup(r.data);
                      });
                    }}
                  >
                    <Field label="Password">
                      <input
                        name="password"
                        type="password"
                        required
                        autoComplete="current-password"
                      />
                    </Field>
                    <button disabled={action.busy}>
                      {t("Siapkan 2FA", "Set up 2FA")}
                    </button>
                  </form>
                )}
                {setup && (
                  <>
                    <p>
                      {t(
                        "Tambahkan kunci berikut ke aplikasi authenticator.",
                        "Add this key to your authenticator app.",
                      )}
                    </p>
                    <code className="secret">{setup.secret}</code>
                    <p>
                      <a href={setup.uri}>
                        {t(
                          "Buka di aplikasi authenticator",
                          "Open in authenticator app",
                        )}
                      </a>
                    </p>
                    <form
                      onSubmit={(e) => {
                        const data = formValues(e);
                        void action.run(async () => {
                          const r = await api.post<{
                            recovery_codes: string[];
                          }>("/two-factor/confirm", data);
                          setCodes(r.data.recovery_codes);
                          setSetup(undefined);
                          await refreshUser();
                        });
                      }}
                    >
                      <Field
                        label={t("Kode authenticator", "Authenticator code")}
                      >
                        <input
                          name="code"
                          required
                          autoComplete="one-time-code"
                          inputMode="numeric"
                          pattern="[0-9]{6}"
                        />
                      </Field>
                      <button disabled={action.busy}>
                        {t("Aktifkan", "Enable")}
                      </button>
                    </form>
                  </>
                )}
                {codes && (
                  <div role="status">
                    <p>
                      {t(
                        "Simpan kode pemulihan ini di tempat aman. Setiap kode hanya berlaku sekali.",
                        "Save these recovery codes securely. Each code works once.",
                      )}
                    </p>
                    <pre>{codes.join("\n")}</pre>
                    <button onClick={() => setCodes(undefined)}>
                      {t("Sudah disimpan", "Saved securely")}
                    </button>
                  </div>
                )}
                {user.two_factor_enabled && (
                  <form
                    onSubmit={(e) => {
                      const data = formValues(e);
                      void action.run(async () => {
                        await api.delete("/two-factor", { data });
                      });
                    }}
                  >
                    <Field label="Password">
                      <input
                        type="password"
                        name="password"
                        required
                        autoComplete="current-password"
                      />
                    </Field>
                    <Field
                      label={t("Kode 2FA / pemulihan", "2FA / recovery code")}
                    >
                      <input
                        name="code"
                        required
                        autoComplete="one-time-code"
                      />
                    </Field>
                    <button disabled={action.busy}>
                      {t("Nonaktifkan 2FA & keluar", "Disable 2FA & sign out")}
                    </button>
                  </form>
                )}
              </section>
            )}
          </div>
          <section
            className="panel profile-danger"
            id="account-preferences"
            hidden={section !== "account-preferences"}
          >
            <h2>
              {t("Permintaan penghapusan akun", "Account deletion request")}
            </h2>
            <p>
              {t(
                "Pengelola akan meninjau klaim terbuka dan kebijakan retensi sebelum menghapus data.",
                "The administrator reviews open claims and the retention policy before deleting data.",
              )}
            </p>
            <form
              onSubmit={(e) => {
                const data = formValues(e);
                void action.run(async () => {
                  await api.post("/deletion-requests", data);
                  deletions.reload();
                });
              }}
            >
              <Field label={t("Alasan", "Reason")}>
                <textarea name="reason" maxLength={2000} />
              </Field>
              <button className="profile-danger-button" disabled={action.busy}>
                {t("Ajukan permintaan", "Request deletion")}
              </button>
            </form>
            <Feedback {...deletions} retry={deletions.reload} />
            {deletions.data?.data.map((d) => (
              <p key={d.id}>
                {d.status} · {d.review_notes || d.reason}
              </p>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
/** Origins whose signed verification links this build may follow. */
export function acceptedVerificationOrigins(
  pageOrigin: string,
  configuredApiOrigin: string,
): string[] {
  const origins = new Set([pageOrigin]);
  if (configuredApiOrigin) {
    try {
      origins.add(new URL(configuredApiOrigin, pageOrigin).origin);
    } catch {
      // An unparsable configuration contributes nothing rather than widening the guard.
    }
  }
  return [...origins];
}

/**
 * Turn the emailed `url` parameter into the relative API path this app calls.
 * The backend signs for APP_URL (the API origin) while the page runs on
 * FRONTEND_URL, so both origins are accepted; anything else is refused. The
 * signed query is forwarded unchanged and still verified by the server.
 */
export function verificationRequestPath(
  raw: string,
  acceptedOrigins: string[],
): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid verification link");
  }
  if (
    !acceptedOrigins.includes(url.origin) ||
    !url.pathname.startsWith("/api/email/verify/") ||
    !url.searchParams.get("expires") ||
    !url.searchParams.get("signature")
  )
    throw new Error("Invalid verification link");
  return url.pathname.replace(/^\/api/, "") + url.search;
}

const configuredApiOrigin = () =>
  import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

export function VerifyEmail() {
  const [params] = useSearchParams();
  const action = useAction();
  const { refreshUser } = useAuth();
  const { t } = useLocale();
  const [done, setDone] = useState(false);
  return (
    <>
      <h1>{t("Verifikasi email", "Verify email")}</h1>
      <Feedback error={action.error} />
      {done ? (
        <p>{t("Email berhasil diverifikasi", "Email verified")}</p>
      ) : (
        <button
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              const requestPath = verificationRequestPath(
                params.get("url") || "",
                acceptedVerificationOrigins(
                  window.location.origin,
                  configuredApiOrigin(),
                ),
              );
              await api.get(requestPath);
              await refreshUser();
              setDone(true);
            })
          }
        >
          {t("Verifikasi alamat email", "Verify email address")}
        </button>
      )}
    </>
  );
}
