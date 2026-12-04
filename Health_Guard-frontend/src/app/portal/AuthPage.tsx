import "../../styles/auth.css";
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
    <main className="hg-auth">
      <header className="hg-auth-header">
        <Link to="/" className="hg-auth-brand">
          <span aria-hidden="true">✚</span> HealthGuard
        </Link>
        <ThemeToggle />
        <label className="hg-language">
          <span className="hg-sr-only">Language</span>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as "id" | "en")}
          >
            <option value="id">Indonesia</option>
            <option value="en">English</option>
          </select>
        </label>
      </header>
      <aside className="hg-auth-art" aria-hidden="true">
        <div className="hg-mint-rings" />
        <svg className="hg-laptop" viewBox="0 0 520 430" fill="none">
          <ellipse
            cx="280"
            cy="352"
            rx="205"
            ry="35"
            fill="#278e83"
            opacity=".14"
          />
          <path
            d="M184 75 Q184 66 193 71 L361 164 Q367 167 367 176 V319 L184 216Z"
            fill="#594580"
          />
          <path d="M193 82 L357 174 V302 L193 210Z" fill="#fff" />
          <path
            d="M184 216 L367 319 L239 394 Q231 398 223 393 L61 301 Q54 296 62 290Z"
            fill="#594580"
          />
          <path d="M184 210 L367 312 L233 388 L58 291Z" fill="#fcfaff" />
          <g transform="matrix(.91 .51 -.91 .51 188 229)" fill="#08758d">
            {Array.from({ length: 5 }, (_, row) =>
              Array.from({ length: 11 }, (_, col) => (
                <rect
                  key={row + "-" + col}
                  x={col * 14}
                  y={row * 14}
                  width="11"
                  height="10"
                  rx="1"
                />
              )),
            )}
            <rect x="28" y="70" width="94" height="10" rx="1" />
          </g>
          <path d="M149 301 L206 333 L176 350 L119 318Z" fill="#66508b" />
          <path
            d="M264 179 V211 M248 195 H280"
            stroke="#bee9df"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <ellipse cx="112" cy="220" rx="29" ry="12" fill="#7abeb2" />
          <path
            d="M94 173 C65 163 65 203 94 200"
            stroke="#e9e0ee"
            strokeWidth="8"
          />
          <path d="M86 161 H132 V204 C132 222 86 222 86 204Z" fill="#fff9ff" />
          <ellipse cx="109" cy="162" rx="23" ry="10" fill="#fdfaff" />
          <ellipse cx="109" cy="162" rx="19" ry="7" fill="#ef7774" />
          <ellipse
            cx="422"
            cy="339"
            rx="48"
            ry="17"
            fill="#398e80"
            opacity=".16"
          />
          <path
            d="M387 278 H451 L445 332 C442 353 393 353 391 332Z"
            fill="#fff9ff"
          />
          <ellipse cx="419" cy="278" rx="32" ry="13" fill="#654477" />
          <path
            d="M418 288 C381 271 381 229 374 195 C409 224 422 249 418 288Z"
            fill="#27957f"
          />
          <path
            d="M420 287 C398 250 416 208 420 166 C439 207 440 251 420 287Z"
            fill="#3da991"
          />
          <path
            d="M422 288 C420 247 447 220 461 185 C459 233 453 276 422 288Z"
            fill="#268b78"
          />
        </svg>
      </aside>
      <section className="hg-auth-main" aria-labelledby="auth-title">
        <div className="hg-auth-form">
          <nav
            className="hg-auth-tabs"
            aria-label={t("Autentikasi", "Authentication")}
          >
            <Link to="/" aria-current={signin ? "page" : undefined}>
              {t("Login", "Login")}
            </Link>
            <Link to="/register" aria-current={isRegister ? "page" : undefined}>
              {t("Daftar", "Sign up")}
            </Link>
          </nav>
          <h1
            id="auth-title"
            className={signin || isRegister ? "hg-sr-only" : undefined}
          >
            {title}
          </h1>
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
                      <Field
                        label={t("Telepon (opsional)", "Phone (optional)")}
                      >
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
                      autoComplete={
                        signin ? "current-password" : "new-password"
                      }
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
          <div className="hg-auth-links">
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
        </div>
      </section>
    </main>
  );
}
