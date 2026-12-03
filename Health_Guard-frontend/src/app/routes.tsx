import { createBrowserRouter, Link, Navigate, useParams } from "react-router";
import { AuthPage } from "./portal/AuthPage";
import { Shell, Notifications } from "./portal/Shell";
import { Guide } from "./portal/Guide";
import { ClaimList } from "./portal/ClaimList";
import { ClaimDetail } from "./portal/ClaimDetail";
import { ClaimForm, Drafts } from "./portal/ClaimForm";
import { Profile, VerifyEmail } from "./portal/Profile";
import { Analytics } from "./portal/Admin";
import { AdminShell } from "./admin/AdminShell";
import { AdminLogin } from "./admin/AdminLogin";
import { AdminOverview } from "./admin/AdminOverview";
import { AdminUsers } from "./admin/AdminUsers";
import { AdminClaims, AdminClaimDetail } from "./admin/AdminClaims";
import { AdminCatalogs } from "./admin/AdminCatalogs";
import {
  AdminAuditLogs,
  AdminDocuments,
  AdminNotifications,
  AdminPayments,
  AdminRetention,
  AdminSettings,
} from "./admin/AdminOperations";

function LegacyReview() {
  const { id } = useParams();
  return <Navigate to={"/claims/" + id} replace />;
}

export const router = createBrowserRouter([
  ...[
    "/",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/accept-invitation",
  ].map((path) => ({ path, Component: AuthPage })),
  // The administrator portal has its own login, layout and session.
  { path: "/admin/login", Component: AdminLogin },
  {
    path: "/admin",
    Component: AdminShell,
    children: [
      { index: true, Component: AdminOverview },
      { path: "users", Component: AdminUsers },
      { path: "claims", Component: AdminClaims },
      { path: "claims/:id", Component: AdminClaimDetail },
      { path: "claims-documents", Component: AdminDocuments },
      { path: "payments", Component: AdminPayments },
      { path: "catalogs", Component: AdminCatalogs },
      { path: "notifications", Component: AdminNotifications },
      { path: "audit-logs", Component: AdminAuditLogs },
      { path: "deletion-requests", Component: AdminRetention },
      { path: "settings", Component: AdminSettings },
    ],
  },
  {
    Component: Shell,
    children: [
      { path: "/claims", Component: ClaimList },
      { path: "/claims/new", Component: ClaimForm },
      { path: "/claims/:id", Component: ClaimDetail },
      { path: "/claims/:id/edit", Component: ClaimForm },
      { path: "/drafts", Component: Drafts },
      { path: "/notifications", Component: Notifications },
      { path: "/profile", Component: Profile },
      { path: "/guide", Component: Guide },
      { path: "/analytics", Component: Analytics },
      { path: "/verify-email", Component: VerifyEmail },
      { path: "/client", element: <Navigate to="/claims" replace /> },
      {
        path: "/client/submit",
        element: <Navigate to="/claims/new" replace />,
      },
      { path: "/client/profile", element: <Navigate to="/profile" replace /> },
      { path: "/client/guide", element: <Navigate to="/guide" replace /> },
      { path: "/analyst", element: <Navigate to="/claims" replace /> },
      { path: "/analyst/review/:id", Component: LegacyReview },
      {
        path: "/analyst/settings",
        element: <Navigate to="/profile" replace />,
      },
      {
        path: "/analyst/unassigned",
        element: <Navigate to="/claims?scope=unassigned" replace />,
      },
      {
        path: "/analyst/assignments",
        element: <Navigate to="/claims?scope=assigned" replace />,
      },
    ],
  },
  {
    path: "*",
    element: (
      <main className="main">
        <div className="page">
          <h1>404</h1>
          <Link to="/claims">HealthGuard</Link>
        </div>
      </main>
    ),
  },
]);
