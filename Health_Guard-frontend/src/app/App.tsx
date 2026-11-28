import { RouterProvider } from "react-router";
import { Toaster } from "sonner";
import type { CSSProperties } from "react";
import { AuthProvider } from "./state/AuthContext";
import { LocaleProvider } from "./portal/locale";
import { router } from "./routes";
import { useTheme } from "./portal/theme";
export default function App() {
  const theme = useTheme();
  return (
    <LocaleProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <Toaster
          theme={theme}
          richColors
          closeButton
          style={{ "--success-text": "var(--positive-text)" } as CSSProperties}
        />
      </AuthProvider>
    </LocaleProvider>
  );
}
