import { useEffect, useState } from "react";
import { Dialog } from "./Dialog";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router";
import { useAuth } from "../state/AuthContext";
import { useLocale } from "./locale";
import { Feedback, date, Pager, useAction, useQuery } from "./shared";
import type { Notice, Page, Catalog } from "./types";
import api from "../api/client";
export function Shell() {
  const location = useLocation();
  const { user, isLoading, logout } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const action = useAction();
  const catalog = useQuery<Catalog>(user ? "/catalog" : null);
  const [count, setCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!user) return;
    let active = true;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    async function poll() {
      try {
        const r = await api.get<{ count: number }>(
          "/notifications/unread-count",
          { signal: controller.signal },
        );
        if (active) setCount(r.data.count);
      } catch {
        /* The notifications page exposes retry and errors. */
      }
    }
    void poll();
    const refresh = () => void poll();
    window.addEventListener("healthguard:notifications-changed", refresh);
    const timer = setInterval(() => {
      if (!document.hidden) void poll();
    }, 30000);
    // SSE uses fetch so bearer tokens never enter a URL.
    if (catalog.data?.features.realtime) {
      const connect = async () => {
        try {
          const response = await fetch("/api/notifications/stream", {
            headers: {
              Authorization: "Bearer " + localStorage.getItem("auth_token"),
            },
            signal: controller.signal,
          });
          if (!response.ok || !response.body) return;
          const reader = response.body.getReader();
          while (active) {
            const chunk = await reader.read();
            if (chunk.done) break;
            void poll();
          }
        } catch {
          /* Polling remains the fallback. */
        } finally {
          if (active) reconnect = setTimeout(() => void connect(), 3000);
        }
      };
      void connect();
    }
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
      clearTimeout(reconnect);
      window.removeEventListener("healthguard:notifications-changed", refresh);
    };
  }, [user, catalog.data?.features.realtime]);
  if (isLoading) return <Feedback loading />;
  if (!user)
    return (
      <Navigate
        to={"/?next=" + encodeURIComponent(location.pathname + location.search)}
        replace
      />
    );
  const navigation = (
    <nav aria-label={t("Navigasi utama", "Main navigation")}>
      <NavLink to="/claims">{t("Daftar klaim", "Claims")}</NavLink>
      {user.role === "client" && (
        <>
          <NavLink to="/claims/new">{t("Ajukan klaim", "New claim")}</NavLink>
          <NavLink to="/drafts">{t("Draf tersimpan", "Saved drafts")}</NavLink>
        </>
      )}
      {user.role === "analyst" && (
        <>
          <NavLink to="/claims?scope=unassigned">
            {t("Belum ditugaskan", "Unassigned")}
          </NavLink>
          <NavLink to="/claims?scope=assigned">
            {t("Tugas saya", "My assignments")}
          </NavLink>
        </>
      )}
      {user.role === "analyst" && (
        <NavLink to="/analytics">{t("Analitik", "Analytics")}</NavLink>
      )}
      <NavLink to="/notifications">
        {t("Notifikasi", "Notifications")}{" "}
        <span className="badge">{count}</span>
      </NavLink>
      <NavLink to="/profile">
        {t("Profil & keamanan", "Profile & security")}
      </NavLink>
      <NavLink to="/guide">{t("Panduan", "Guide")}</NavLink>
    </nav>
  );
  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        {t("Langsung ke konten", "Skip to content")}
      </a>
      <aside className="sidebar">
        <Link className="brand" to="/claims">
          <span className="brand-mark" aria-hidden="true">
            HG
          </span>
          <span>
            <strong>HealthGuard</strong>
            <small>{t("Portal klaim", "Claims portal")}</small>
          </span>
        </Link>
        <div className="sidebar-identity">
          <span className="sidebar-avatar" aria-hidden="true">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{user.name}</strong>
            <small>
              {user.role === "analyst"
                ? t("Analis", "Analyst")
                : t("Klien", "Client")}
            </small>
          </div>
        </div>
        <div className="desktop-navigation">{navigation}</div>
        <button
          className="mobile-menu-toggle"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          {t("Buka menu", "Open menu")}
        </button>
        <div className="sidebar-footer">
          <span>{t("HealthGuard", "HealthGuard")}</span>
          <small>{t("Klaim kesehatan, lebih jelas.", "Health claims, made clear.")}</small>
        </div>
      </aside>
      {menuOpen && (
        <Dialog label={t("Menu navigasi", "Navigation menu")} onClose={() => setMenuOpen(false)}>
          <div className="panel mobile-navigation">
            <button onClick={() => setMenuOpen(false)}>{t("Tutup menu", "Close menu")}</button>
            <div onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setMenuOpen(false);
            }}>{navigation}</div>
          </div>
        </Dialog>
      )}
      <main id="main" className="main">
        <header className="topbar">
          <div className="topbar-title">
            <span className="eyebrow">{t("Ruang kerja", "Workspace")}</span>
            <strong>
              {user.role === "analyst"
                ? t("Operasional analis", "Analyst operations")
                : t("Akun klien", "Client account")}
            </strong>
          </div>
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
              <span aria-hidden="true">🇮🇩</span> ID
            </button>
            <button
              type="button"
              aria-pressed={locale === "en"}
              className={locale === "en" ? "active" : ""}
              onClick={() => setLocale("en")}
            >
              <span aria-hidden="true">🇬🇧</span> EN
            </button>
          </div>
          <button disabled={action.busy} onClick={() => void action.run(logout)}>
            {t("Keluar", "Sign out")}
          </button>
        </header>
        <div className="page">
          <Feedback error={action.error} />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
export function Notifications() {
  const [page, setPage] = useState(1);
  const query = useQuery<Page<Notice>>("/notifications?page=" + page);
  const action = useAction();
  const navigate = useNavigate();
  const { t } = useLocale();
  return (
    <>
      <h1>{t("Notifikasi", "Notifications")}</h1>
      <button
        disabled={action.busy}
        onClick={() =>
          void action.run(async () => {
            await api.post("/notifications/read-all");
            window.dispatchEvent(
              new Event("healthguard:notifications-changed"),
            );
            query.reload();
          })
        }
      >
        {t("Tandai semua dibaca", "Mark all read")}
      </button>
      <Feedback {...query} retry={query.reload} />
      <Feedback error={action.error} />
      {query.data?.data.map((n) => (
        <article className="panel" key={n.id}>
          <button
            className="link-button"
            onClick={() =>
              void action.run(async () => {
                try {
                  await api.post("/notifications/" + n.id + "/read");
                  window.dispatchEvent(
                    new Event("healthguard:notifications-changed"),
                  );
                } finally {
                  if (n.claim_id) navigate("/claims/" + n.claim_id);
                  else query.reload();
                }
              })
            }
          >
            <strong>
              {!n.is_read && "● "}
              {n.title}
            </strong>
          </button>
          <p>{n.body}</p>
          <small>{date(n.created_at)}</small>
        </article>
      ))}
      {query.data && (
        <Pager page={page} last={query.data.last_page} onChange={setPage} />
      )}
    </>
  );
}
export function Guide() {
  const { t } = useLocale();
  return (
    <>
      <h1>{t("Panduan klaim", "Claim guide")}</h1>
      <section className="panel">
        <ol>
          <li>
            {t(
              "Lengkapi profil dan data pengajuan. Simpan draf untuk melanjutkan nanti.",
              "Complete your profile and claim details. Save a draft to continue later.",
            )}
          </li>
          <li>
            {t(
              "Unggah bukti PDF, JPG, PNG, DOC atau DOCX, maksimal 10 MB per berkas.",
              "Upload PDF, JPG, PNG, DOC or DOCX evidence, up to 10 MB per file.",
            )}
          </li>
          <li>
            {t(
              "Pantau status, histori, dan chat pada detail klaim.",
              "Follow status, history, and chat in claim details.",
            )}
          </li>
          <li>
            {t(
              "Jika diminta informasi tambahan atau klaim ditolak/disetujui sebagian, perbaiki data lalu ajukan ulang.",
              "If more information is requested or a claim is rejected/partially approved, correct and resubmit it.",
            )}
          </li>
          <li>
            {t(
              "Catatan pembayaran menampilkan referensi pembayaran dari pengelola.",
              "Payment records show payment references recorded by the administrator.",
            )}
          </li>
        </ol>
      </section>
    </>
  );
}
