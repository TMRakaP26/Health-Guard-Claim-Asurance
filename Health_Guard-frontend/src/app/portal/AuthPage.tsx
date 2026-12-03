import healthcareIllustration from "../../assets/login-healthcare.png";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Dialog } from "./Dialog";
import { ThemeToggle } from "./theme";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";
import { useAuth } from "../state/AuthContext";
import { useLocale } from "./locale";
import { Field, Feedback, formValues, useAction } from "./shared";
import { getQuickUsers, removeQuickUserByEmail } from "../utils/cookies";
import api from "../api/client";
type Registration = {
  name: string;
  username: string;
  phone: string;
  date_of_birth: string;
  bpjs_number: string;
  address: string;
  password: string;
  password_confirmation: string;
};
const emptyRegistration: Registration = {
  name: "",
  username: "",
  phone: "",
  date_of_birth: "",
  bpjs_number: "",
  address: "",
  password: "",
  password_confirmation: "",
};
export function AuthPage() {
  const { user, isLoading, login, register } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const path = useLocation().pathname;
  const [params] = useSearchParams();
  const action = useAction();
  const [done, setDone] = useState("");
  const [email, setEmail] = useState("");
  const [quick, setQuick] = useState(getQuickUsers);
  const [challenge, setChallenge] = useState<Record<string, string> | null>(
    null,
  );
  const today = new Date().toLocaleDateString("en-CA");
  const verification = useAction();
  const [registration, setRegistration] =
    useState<Registration>(emptyRegistration);
  const [registerStep, setRegisterStep] = useState(1);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(registerStep);
  useEffect(() => {
    if (previousStep.current !== registerStep) stepHeading.current?.focus();
    previousStep.current = registerStep;
  }, [registerStep]);
  function updateRegistration(key: keyof Registration, value: string) {
    setRegistration((old) => ({ ...old, [key]: value }));
  }
  const registerStepLabels = [
    t("Data akun", "Account details"),
    t("Profil pasien", "Patient profile"),
    t("Keamanan akun", "Account security"),
  ];
  const isRegister = path === "/register";
  const reset = path === "/reset-password";
  const forgot = path === "/forgot-password";
  const invite = path === "/accept-invitation";
  const signin = !(isRegister || reset || forgot || invite);
  if (isLoading) return <Feedback loading />;
  const next = params.get("next") || "/claims";
  if (user && (signin || isRegister))
    return (
      <Navigate
        to={
          next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
            ? next
            : "/claims"
        }
        replace
      />
    );
  const title = isRegister
    ? t("Buat akun", "Create account")
    : reset
      ? t("Atur ulang password", "Reset password")
      : forgot
        ? t("Lupa password", "Forgot password")
        : invite
          ? t("Terima undangan", "Accept invitation")
          : t("Masuk ke HealthGuard", "Sign in to HealthGuard");
  return (
    <main className="auth-layout">
      <aside className="auth-art">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            +
          </span>
          HealthGuard
        </div>
        <h2 className="auth-intro-title">
          {t("Pengajuan klaim kesehatan", "Health claim submissions")}
        </h2>
        <p>
          {t(
            "Pantau pengajuan dan berkomunikasi dengan analis dalam satu tempat.",
            "Track submissions and communicate with your analyst in one place.",
          )}
        </p>
        <img
          className="auth-illustration"
          src={healthcareIllustration}
          alt=""
        />
      </aside>
      <section className="auth-card">
        <div className="auth-toolbar">
          <ThemeToggle />
          <label className="language">
            {t("Bahasa", "Language")}{" "}
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as "id" | "en")}
            >
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <h1>{title}</h1>
        <Feedback error={action.error} />
        {done && (
          <p role="status" className="success">
            {done}
          </p>
        )}
        <form
          onSubmit={(e) => {
            if (isRegister) {
              e.preventDefault();
              if (registerStep < registerStepLabels.length) {
                setRegisterStep(registerStep + 1);
                return;
              }
              void action.run(() => register({ ...registration, email }));
              return;
            }
            const data = formValues(e);
            void action.run(async () => {
              if (signin) {
                try {
                  await login(data);
                } catch (error) {
                  if (
                    axios.isAxiosError(error) &&
                    error.response?.status === 422 &&
                    error.response.data?.errors?.two_factor_code
                  ) {
                    setChallenge(data);
                  } else throw error;
                }
              } else if (forgot) {
                await api.post("/forgot-password", data);
                setDone(
                  t(
                    "Jika alamat terdaftar, petunjuk reset akan dikirim.",
                    "If the address is registered, reset instructions will be sent.",
                  ),
                );
              } else if (reset) {
                await api.post("/reset-password", {
                  ...data,
                  token: params.get("token"),
                });
                setDone(
                  t(
                    "Password diubah. Silakan masuk.",
                    "Password changed. Please sign in.",
                  ),
                );
              } else {
                await api.post("/invitations/accept", {
                  ...data,
                  token: params.get("token"),
                });
                setDone(
                  t(
                    "Akun siap. Silakan masuk dan lengkapi profil Anda.",
                    "Account ready. Sign in and complete your profile.",
                  ),
                );
              }
            });
          }}
        >
          {isRegister ? (
            <>
              <ol
                className="steps auth-steps"
                aria-label={t("Langkah pendaftaran", "Registration steps")}
              >
                {registerStepLabels.map((label, index) => (
                  <li
                    key={label}
                    aria-current={
                      registerStep === index + 1 ? "step" : undefined
                    }
                  >
                    {index + 1}. {label}
                  </li>
                ))}
              </ol>
              {registerStep === 1 && (
                <section
                  className="auth-step"
                  aria-labelledby="register-step-heading"
                >
                  <h2
                    id="register-step-heading"
                    ref={stepHeading}
                    tabIndex={-1}
                    className="auth-step-heading"
                  >
                    {registerStepLabels[0]}
                  </h2>
                  <Field label={t("Nama lengkap", "Full name")}>
                    <input
                      name="name"
                      required
                      maxLength={255}
                      autoComplete="name"
                      value={registration.name}
                      onChange={(e) =>
                        updateRegistration("name", e.target.value)
                      }
                    />
                  </Field>
                  <Field label="Email">
                    <input
                      type="email"
                      name="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                  <div className="auth-field-row">
                    <Field
                      label={t("Username (opsional)", "Username (optional)")}
                    >
                      <input
                        name="username"
                        maxLength={255}
                        autoComplete="username"
                        value={registration.username}
                        onChange={(e) =>
                          updateRegistration("username", e.target.value)
                        }
                      />
                    </Field>
                    <Field label={t("Telepon (opsional)", "Phone (optional)")}>
                      <input
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        maxLength={20}
                        autoComplete="tel"
                        value={registration.phone}
                        onChange={(e) =>
                          updateRegistration("phone", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                </section>
              )}
              {registerStep === 2 && (
                <section
                  className="auth-step"
                  aria-labelledby="register-step-heading"
                >
                  <h2
                    id="register-step-heading"
                    ref={stepHeading}
                    tabIndex={-1}
                    className="auth-step-heading"
                  >
                    {registerStepLabels[1]}
                  </h2>
                  <div className="auth-field-row">
                    <Field
                      label={t(
                        "Tanggal lahir (opsional)",
                        "Date of birth (optional)",
                      )}
                    >
                      <input
                        name="date_of_birth"
                        type="date"
                        max={today}
                        autoComplete="bday"
                        value={registration.date_of_birth}
                        onChange={(e) =>
                          updateRegistration("date_of_birth", e.target.value)
                        }
                      />
                    </Field>
                    <Field
                      label={t("BPJS (opsional)", "BPJS number (optional)")}
                    >
                      <input
                        name="bpjs_number"
                        inputMode="numeric"
                        maxLength={30}
                        value={registration.bpjs_number}
                        onChange={(e) =>
                          updateRegistration("bpjs_number", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                  <Field label={t("Alamat (opsional)", "Address (optional)")}>
                    <textarea
                      name="address"
                      rows={3}
                      maxLength={1000}
                      autoComplete="street-address"
                      value={registration.address}
                      onChange={(e) =>
                        updateRegistration("address", e.target.value)
                      }
                    />
                  </Field>
                  <p className="hint">
                    {t(
                      "Data ini dapat dilengkapi atau diubah nanti di halaman Profil & keamanan. ID Client dibuat otomatis setelah akun berhasil dibuat.",
                      "You can complete or change these details later in Profile & security. Your Client ID is generated automatically after registration.",
                    )}
                  </p>
                </section>
              )}
              {registerStep === 3 && (
                <section
                  className="auth-step"
                  aria-labelledby="register-step-heading"
                >
                  <h2
                    id="register-step-heading"
                    ref={stepHeading}
                    tabIndex={-1}
                    className="auth-step-heading"
                  >
                    {registerStepLabels[2]}
                  </h2>
                  <Field label="Password">
                    <input
                      name="password"
                      type="password"
                      minLength={8}
                      maxLength={128}
                      required
                      autoComplete="new-password"
                      value={registration.password}
                      onChange={(e) =>
                        updateRegistration("password", e.target.value)
                      }
                    />
                  </Field>
                  <Field label={t("Konfirmasi password", "Confirm password")}>
                    <input
                      name="password_confirmation"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={registration.password_confirmation}
                      onChange={(e) =>
                        updateRegistration(
                          "password_confirmation",
                          e.target.value,
                        )
                      }
                    />
                  </Field>
                  <p className="hint">
                    {t(
                      "Gunakan minimal 8 karakter.",
                      "Use at least 8 characters.",
                    )}
                  </p>
                </section>
              )}
              <div className="auth-step-actions">
                {registerStep > 1 && (
                  <button
                    type="button"
                    disabled={action.busy}
                    onClick={() => setRegisterStep(registerStep - 1)}
                  >
                    {t("Kembali", "Back")}
                  </button>
                )}
                <button className="primary" disabled={action.busy}>
                  {action.busy
                    ? t("Memproses…", "Working…")
                    : registerStep < registerStepLabels.length
                      ? t("Lanjut", "Continue")
                      : t("Buat akun", "Create account")}
                </button>
              </div>
            </>
          ) : (
            <>
              {invite && (
                <Field label={t("Nama lengkap", "Full name")}>
                  <input
                    name="name"
                    required
                    maxLength={255}
                    autoComplete="name"
                  />
                </Field>
              )}
              {!invite && (
                <Field label="Email">
                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    value={reset ? params.get("email") || email : email}
                    onChange={(e) => setEmail(e.target.value)}
                    readOnly={reset && !!params.get("email")}
                  />
                </Field>
              )}
              {!forgot && (
                <Field label="Password">
                  <input
                    name="password"
                    type="password"
                    minLength={signin ? 1 : 8}
                    maxLength={128}
                    required
                    autoComplete={signin ? "current-password" : "new-password"}
                  />
                </Field>
              )}
              {(reset || invite) && (
                <Field label={t("Konfirmasi password", "Confirm password")}>
                  <input
                    name="password_confirmation"
                    type="password"
                    required
                    autoComplete="new-password"
                  />
                </Field>
              )}
            </>
          )}
          {!isRegister && (
            <button className="primary" disabled={action.busy}>
              {action.busy
                ? t("Memproses…", "Working…")
                : signin
                  ? t("Masuk", "Sign in")
                  : title}
            </button>
          )}
        </form>
        {challenge && signin && (
          <Dialog
            label={t("Verifikasi akun", "Verify account")}
            onClose={() => setChallenge(null)}
          >
            <section className="panel">
              <h2>{t("Verifikasi akun", "Verify account")}</h2>
              <p>
                {t(
                  "Akun ini menggunakan autentikasi dua faktor. Masukkan kode authenticator atau kode pemulihan Anda.",
                  "This account uses two-factor authentication. Enter your authenticator or recovery code.",
                )}
              </p>
              <Feedback error={verification.error} />
              <form
                onSubmit={(e) => {
                  const data = formValues(e);
                  void verification.run(async () => {
                    await login({ ...challenge, ...data });
                    setChallenge(null);
                  });
                }}
              >
                <Field label={t("Kode verifikasi", "Verification code")}>
                  <input
                    autoFocus
                    name="two_factor_code"
                    required
                    autoComplete="one-time-code"
                  />
                </Field>
                <button disabled={verification.busy}>
                  {t("Verifikasi", "Verify")}
                </button>
                <button
                  type="button"
                  disabled={verification.busy}
                  onClick={() => setChallenge(null)}
                >
                  {t("Batal", "Cancel")}
                </button>
              </form>
            </section>
          </Dialog>
        )}
        <div className="actions">
          <Link to="/">{t("Masuk", "Sign in")}</Link>
          <Link to="/register">{t("Daftar", "Register")}</Link>
          <Link to="/forgot-password">
            {t("Lupa password?", "Forgot password?")}
          </Link>
        </div>
        {signin && quick.length > 0 && (
          <section>
            <h2>{t("Akun tersimpan", "Saved accounts")}</h2>
            {quick.map((q) => (
              <div className="actions" key={q.email}>
                <button onClick={() => setEmail(q.email)}>
                  {q.name} · {q.email}
                </button>
                <button
                  aria-label={
                    t("Hapus akun tersimpan ", "Remove saved account ") +
                    q.email
                  }
                  onClick={() => {
                    removeQuickUserByEmail(q.email);
                    setQuick(getQuickUsers());
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </section>
        )}
      </section>
    </main>
  );
}
