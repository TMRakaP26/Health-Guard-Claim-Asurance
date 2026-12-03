import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useLocale } from "../portal/locale";
import { Field, Feedback, formValues, useAction } from "../portal/shared";
import { ThemeToggle } from "../portal/theme";
import { useAdminAuth } from "../state/AdminAuthContext";

function safeNext(value: string | null) {
  if (!value) return "/admin";
  return value.startsWith("/admin") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : "/admin";
}

export function AdminLogin() {
  const { admin, isLoading, login } = useAdminAuth();
  const { t, locale, setLocale } = useLocale();
  const action = useAction();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [done, setDone] = useState("");

  if (isLoading) return <Feedback loading />;
  if (admin) return <Navigate to={safeNext(params.get("next"))} replace />;

  return (
    <main className="admin-login">
      <section className="admin-login-aside">
        <Link className="admin-brand" to="/admin/login">
          <span className="admin-brand-mark" aria-hidden="true">
            HG
          </span>
          <span>
            <strong>HealthGuard</strong>
            <small>{t("Konsol administrator", "Administrator console")}</small>
          </span>
        </Link>
        <div>
          <span className="eyebrow">{t("Akses terbatas", "Restricted access")}</span>
          <h1>
            {t(
              "Satu instalasi. Satu administrator.",
              "One installation. One administrator.",
            )}
          </h1>
          <p>
            {t(
              "Portal ini terpisah dari akun Klien dan Analis. Sesi administrator tidak dapat membuka data klaim sebagai pengguna biasa, dan sesi pengguna tidak dapat membuka portal ini.",
              "This portal is separate from Client and Analyst accounts. An administrator session cannot act as a normal user, and a user session cannot open this portal.",
            )}
          </p>
        </div>
        <p className="admin-login-note">
          {t(
            "Akun dibuat dari terminal server dengan perintah healthguard:create-admin.",
            "The account is provisioned from the server terminal with healthguard:create-admin.",
          )}
        </p>
      </section>

      <section className="admin-login-card">
        <div className="auth-toolbar">
          <ThemeToggle />
        <div
          className="locale-switch"
          role="group"
          aria-label={t("Pilih bahasa", "Choose language")}
        >
          <button
            type="button"
            aria-pressed={locale === "id"}
            className={locale === "id" ? "active" : ""}
            onClick={() => setLocale("id")}
          >
            ID
          </button>
          <button
            type="button"
            aria-pressed={locale === "en"}
            className={locale === "en" ? "active" : ""}
            onClick={() => setLocale("en")}
          >
            EN
          </button>
        </div>
        </div>
        <h2>{t("Masuk ke portal administrator", "Sign in to the administrator portal")}</h2>
        <p className="hint">
          {t(
            "Gunakan kredensial administrator yang dibuat operator.",
            "Use the administrator credentials provisioned by the operator.",
          )}
        </p>
        <Feedback error={action.error} />
        {done && (
          <p role="status" className="success">
            {done}
          </p>
        )}
        <form
          className="stack"
          onSubmit={(event) => {
            const data = formValues(event);
            void action.run(async () => {
              await login(data);
              setDone("");
              navigate(safeNext(params.get("next")), { replace: true });
            });
          }}
        >
          <Field label="Email">
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              maxLength={255}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </Field>
          <button className="primary admin-primary" disabled={action.busy}>
            {action.busy
              ? t("Memverifikasi…", "Verifying…")
              : t("Masuk sebagai administrator", "Sign in as administrator")}
          </button>
        </form>
        <p className="hint">
          {t("Bukan administrator? ", "Not an administrator? ")}
          <Link to="/">{t("Kembali ke portal pengguna", "Return to the user portal")}</Link>
        </p>
      </section>
    </main>
  );
}
