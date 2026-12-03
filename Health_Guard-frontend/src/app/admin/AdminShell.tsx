import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router";
import { Dialog } from "../portal/Dialog";
import { useLocale } from "../portal/locale";
import { Feedback } from "../portal/shared";
import { ThemeToggle } from "../portal/theme";
import { useAdminAuth } from "../state/AdminAuthContext";
import { Icon, type IconName } from "./Icon";

const LINKS: { to: string; end?: boolean; label: [string, string]; icon: IconName }[] = [
  { to: "/admin", end: true, label: ["Ikhtisar", "Overview"], icon: "overview" },
  { to: "/admin/users", label: ["Pengguna", "Users"], icon: "users" },
  { to: "/admin/claims", label: ["Klaim", "Claims"], icon: "claims" },
  { to: "/admin/claims-documents", label: ["Dokumen klaim", "Claim documents"], icon: "documents" },
  { to: "/admin/payments", label: ["Pembayaran", "Payments"], icon: "payments" },
  { to: "/admin/catalogs", label: ["Katalog", "Catalogs"], icon: "catalog" },
  { to: "/admin/notifications", label: ["Notifikasi", "Notifications"], icon: "notifications" },
  { to: "/admin/audit-logs", label: ["Log audit", "Audit log"], icon: "audit" },
  { to: "/admin/deletion-requests", label: ["Retensi data", "Data retention"], icon: "audit" },
  { to: "/admin/settings", label: ["Pengaturan", "Settings"], icon: "settings" },
];

export function AdminShell() {
  const { admin, isLoading, logout } = useAdminAuth();
  const { t, locale, setLocale } = useLocale();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (isLoading)
    return (
      <main className="admin-boot" aria-busy="true">
        <h1>HealthGuard Admin</h1>
        <Feedback loading />
      </main>
    );
  if (!admin) {
    return (
      <Navigate
        to={"/admin/login?next=" + encodeURIComponent(location.pathname)}
        replace
      />
    );
  }

  const current =
    LINKS.find((link) =>
      link.end
        ? location.pathname === link.to
        : location.pathname.startsWith(link.to),
    ) ?? LINKS[0];
  const title = t(current.label[0], current.label[1]);

  const navigation = (
    <nav className="admin-nav" aria-label={t("Navigasi administrator", "Administrator navigation")}>
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) => (isActive ? "active" : undefined)}
        >
          <Icon name={link.icon} />
          <span>{t(link.label[0], link.label[1])}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="admin-shell">
      <a className="skip" href="#admin-main">
        {t("Langsung ke konten", "Skip to content")}
      </a>
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin">
          <span className="admin-brand-mark" aria-hidden="true">
            HG
          </span>
          <span>
            <strong>HealthGuard</strong>
            <small>{t("Konsol administrator", "Administrator console")}</small>
          </span>
        </Link>
        {navigation}
        <div className="admin-sidebar-footer">
          <span className="admin-avatar" aria-hidden="true">
            {admin.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{admin.name}</strong>
            <small>{admin.email}</small>
          </div>
        </div>
      </aside>

      <div className="admin-frame">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" />
            {t("Menu", "Menu")}
          </button>
          <div className="admin-crumb">
            <span>{t("Administrator", "Administrator")}</span>
            <span aria-hidden="true">/</span>
            <strong>{title}</strong>
          </div>
          <div className="admin-session">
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
            <span className="admin-identity">
              <strong>{admin.name}</strong>
              <small>{t("Administrator tunggal", "Singleton administrator")}</small>
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={() => void logout()}
              aria-label={t("Keluar dari portal administrator", "Sign out of the administrator portal")}
              title={t("Keluar", "Sign out")}
            >
              <Icon name="logout" />
            </button>
          </div>
        </header>

        <main id="admin-main" className="admin-main">
          <div className="page">
            <Outlet />
          </div>
        </main>
      </div>

      {menuOpen && (
        <Dialog
          label={t("Menu administrator", "Administrator menu")}
          onClose={() => setMenuOpen(false)}
        >
          <div className="panel admin-mobile-panel">
            <button type="button" onClick={() => setMenuOpen(false)}>
              {t("Tutup menu", "Close menu")}
            </button>
            <div
              onClick={(event) => {
                if ((event.target as HTMLElement).closest("a")) setMenuOpen(false);
              }}
            >
              {navigation}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
