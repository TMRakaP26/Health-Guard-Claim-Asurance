import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import "../../styles/client-claims.css";
import { ThemeToggle } from "./theme";
import { toast } from "sonner";
import { Dialog } from "./Dialog";
import { Link, Navigate, Outlet, useNavigate, useLocation } from "react-router";
import { useAuth } from "../state/AuthContext";
import { useLocale } from "./locale";
import { Feedback, date, message, Pager, useAction, useQuery } from "./shared";
import type { Notice, Page, Catalog } from "./types";
import api from "../api/client";
export function Shell() {
  const location = useLocation();
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const animation = contentRef.current?.animate?.(
      [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 400, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
    return () => animation?.cancel();
  }, [location.pathname]);
  const navigate = useNavigate();
  const { user, isLoading, logout } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const action = useAction();
  const catalog = useQuery<Catalog>(user ? "/catalog" : null);
  const [count, setCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const notificationCursor = useRef<{ userId: number; latest: number } | null>(
    null,
  );
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    let polling = false;
    let refreshPending = false;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    async function poll() {
      if (polling) {
        refreshPending = true;
        return;
      }
      polling = true;
      try {
        const r = await api.get<{ count: number }>(
          "/notifications/unread-count",
          { signal: controller.signal },
        );
        if (active) setCount(r.data.count);
        const notices = await api.get<Page<Notice>>(
          "/notifications?per_page=50",
          { signal: controller.signal },
        );
        if (!active || !Array.isArray(notices.data.data)) return;
        const items = notices.data.data;
        const previous = notificationCursor.current;
        const latest = Math.max(0, ...items.map((n) => n.id));
        notificationCursor.current = {
          userId: userId!,
          latest: Math.max(
            latest,
            previous && previous.userId === userId ? previous.latest : 0,
          ),
        };
        if (previous && previous.userId === userId) {
          const fresh = items.filter(
            (n) => n.id > previous.latest && !n.is_read,
          );
          // One popup per batch prevents a burst of notifications from covering the page.
          if (fresh.length) {
            const notice = fresh[0];
            toast.info(
              fresh.length === 1
                ? notice.title
                : locale === "id"
                  ? `${fresh.length} notifikasi baru`
                  : `${fresh.length} new notifications`,
              {
                id: `notification-${userId}-${notice.id}`,
                description: fresh.length === 1 ? notice.body : undefined,
                action: {
                  label: locale === "id" ? "Lihat" : "View",
                  onClick: () =>
                    navigate(
                      fresh.length === 1 && notice.claim_id
                        ? "/claims/" + notice.claim_id
                        : "/notifications",
                    ),
                },
              },
            );
          }
        }
      } catch {
        /* The notifications page exposes retry and errors. */
      } finally {
        polling = false;
        if (refreshPending && active) {
          refreshPending = false;
          void poll();
        }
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
  }, [userId, catalog.data?.features.realtime, locale, navigate]);
  if (isLoading) return <Feedback loading />;
  if (!user)
    return (
      <Navigate
        to={"/?next=" + encodeURIComponent(location.pathname + location.search)}
        replace
      />
    );
  const routeLabels: Record<string, [string, string]> = {
    "/claims": ["Daftar klaim", "Claims"],
    "/claims/new": ["Pengajuan klaim", "Submit claim"],
    "/drafts": ["Draf tersimpan", "Saved drafts"],
    "/profile": ["Profil & keamanan", "Profile & security"],
    "/notifications": ["Notifikasi", "Notifications"],
    "/guide": ["Panduan", "Guide"],
    "/analytics": ["Analitik", "Analytics"],
    "/admin": ["Administrasi", "Administration"],
    "/verify-email": ["Verifikasi email", "Verify email"],
  };
  const routeLabel =
    routeLabels[location.pathname] ||
    (location.pathname.endsWith("/edit")
      ? ["Perbaiki klaim", "Edit claim"]
      : ["Detail klaim", "Claim details"]);
  const pageKind =
    location.pathname === "/claims/new" || location.pathname.endsWith("/edit")
      ? "claim-form"
      : location.pathname.startsWith("/claims/")
        ? "claim-detail"
        : location.pathname.slice(1);
  const navigation = (
    <nav aria-label={t("Navigasi utama", "Main navigation")}>
      <PortalLink to="/claims">{t("Daftar klaim", "Claims")}</PortalLink>
      {user.role === "client" && (
        <>
          <PortalLink to="/claims/new">
            {t("Ajukan klaim", "New claim")}
          </PortalLink>
          <PortalLink to="/drafts">
            {t("Draf tersimpan", "Saved drafts")}
          </PortalLink>
        </>
      )}
      {user.role === "analyst" && (
        <>
          <PortalLink to="/claims?scope=unassigned">
            {t("Belum ditugaskan", "Unassigned")}
          </PortalLink>
          <PortalLink to="/claims?scope=assigned">
            {t("Tugas saya", "My assignments")}
          </PortalLink>
        </>
      )}
      {user.role !== "client" && (
        <PortalLink to="/analytics">{t("Analitik", "Analytics")}</PortalLink>
      )}
      {user.role === "admin" && (
        <PortalLink to="/admin">
          {t("Administrasi", "Administration")}
        </PortalLink>
      )}
      <PortalLink to="/notifications">
        {t("Notifikasi", "Notifications")}{" "}
        <span className="nav-count">{count}</span>
      </PortalLink>
      {user.role !== "admin" && (
        <PortalLink to="/guide">{t("Panduan", "Guide")}</PortalLink>
      )}
    </nav>
  );
  return (
    <div className="app-shell" data-page={pageKind}>
      <a className="skip" href="#main">
        {t("Langsung ke konten", "Skip to content")}
      </a>
      <aside className="sidebar">
        <Link className="brand" to="/claims">
          <span className="brand-mark" aria-hidden="true">
            +
          </span>
          HealthGuard
        </Link>
        <button
          className="mobile-menu-toggle"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          {t("Buka menu", "Open menu")}
        </button>
        <p>
          {user.name}
          <br />
          <small>
            {user.role === "client"
              ? t("Klien", "Client")
              : user.role === "analyst"
                ? t("Analis", "Analyst")
                : "Administrator"}
          </small>
        </p>
        <div className="desktop-navigation">{navigation}</div>
      </aside>
      {menuOpen && (
        <Dialog
          label={t("Menu navigasi", "Navigation menu")}
          onClose={() => setMenuOpen(false)}
        >
          <div className="panel mobile-navigation">
            <button onClick={() => setMenuOpen(false)}>
              {t("Tutup menu", "Close menu")}
            </button>
            <div
              onClick={(event) => {
                if ((event.target as HTMLElement).closest("a"))
                  setMenuOpen(false);
              }}
            >
              {navigation}
            </div>
          </div>
        </Dialog>
      )}
      <main id="main" className="main">
        <header className="topbar">
          {
            <>
              <span className="claims-breadcrumb">
                {user.role === "client"
                  ? t("Portal klien", "Client workspace")
                  : user.role === "analyst"
                    ? t("Portal analis", "Analyst workspace")
                    : t("Administrasi", "Administration")}
                <span aria-hidden="true"> / </span>
                <strong>{t(routeLabel[0], routeLabel[1])}</strong>
              </span>
              <Link
                className="claims-profile"
                to="/profile"
                aria-label={t("Profil & keamanan", "Profile & security")}
                title={t("Profil & keamanan", "Profile & security")}
                aria-current={
                  location.pathname === "/profile" ? "page" : undefined
                }
              >
                <span aria-hidden="true">
                  {user.profile_photo ? (
                    <img
                      className="topbar-avatar"
                      src={"/storage/" + user.profile_photo}
                      alt=""
                    />
                  ) : (
                    user.name.trim().charAt(0).toUpperCase()
                  )}
                </span>
              </Link>
            </>
          }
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
          <button
            disabled={action.busy}
            onClick={() => void action.run(logout)}
          >
            {t("Keluar", "Sign out")}
          </button>
        </header>
        <Feedback error={action.error} />
        <div className="portal-content" ref={contentRef}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
export function Notifications() {
  const [page, setPage] = useState(1);
  const [ready, setReady] = useState(false);
  const query = useQuery<Page<Notice>>(
    ready ? "/notifications?page=" + page : null,
  );
  const action = useAction();
  const navigate = useNavigate();
  const { t } = useLocale();
  const { user } = useAuth();
  const [readError, setReadError] = useState("");
  const [marking, setMarking] = useState(false);
  const reload = query.reload;
  const markAllRead = useCallback(async () => {
    setMarking(true);
    setReadError("");
    try {
      await api.post("/notifications/read-all");
      window.dispatchEvent(new Event("healthguard:notifications-changed"));
      reload();
    } catch (error) {
      setReadError(message(error));
    } finally {
      setMarking(false);
      setReady(true);
    }
  }, [reload]);
  useEffect(() => {
    setReady(false);
    if (user?.id) void markAllRead();
  }, [user?.id, markAllRead]);
  return (
    <>
      <h1>{t("Notifikasi", "Notifications")}</h1>
      <button disabled={marking} onClick={() => void markAllRead()}>
        {t("Tandai semua dibaca", "Mark all read")}
      </button>
      <Feedback {...query} retry={query.reload} />
      {!ready && <Feedback loading />}
      <Feedback error={action.error} />
      <Feedback error={readError} retry={() => void markAllRead()} />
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

// Query scopes are distinct destinations even though they share /claims.
function PortalLink({ to, children }: { to: string; children: ReactNode }) {
  const location = useLocation();
  const [pathname, search = ""] = to.split("?");
  const scope = new URLSearchParams(search).get("scope");
  const currentScope = new URLSearchParams(location.search).get("scope");
  const active =
    pathname === "/claims"
      ? scope
        ? location.pathname === pathname && currentScope === scope
        : (location.pathname === pathname && !currentScope) ||
          (location.pathname.startsWith("/claims/") &&
            location.pathname !== "/claims/new")
      : location.pathname === pathname;
  return (
    <Link
      className="nav-link"
      to={to}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
