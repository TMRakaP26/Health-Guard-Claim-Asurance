import { RouterProvider } from "react-router";
import { Toaster } from "sonner";
import type { CSSProperties } from "react";
import { AuthProvider } from "./state/AuthContext";
import { AdminAuthProvider } from "./state/AdminAuthContext";
import { LocaleProvider } from "./portal/locale";
import { router } from "./routes";
import { useTheme } from "./portal/theme";

export default function App() {
  const theme = useTheme();
  return (
    <LocaleProvider>
      <AuthProvider>
        <AdminAuthProvider>
          <RouterProvider router={router} />
          <Toaster
            theme={theme}
            richColors
            closeButton
            style={{ "--success-text": "var(--success)" } as CSSProperties}
          />
        </AdminAuthProvider>
      </AuthProvider>
    </LocaleProvider>
  );
}
