import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import adminApi from "../api/adminClient";

export interface AdminIdentity {
  id: number;
  name: string;
  email: string;
  role: "administrator";
  is_active: boolean;
  last_login_at: string | null;
  created_at?: string;
}

interface AdminAuth {
  admin: AdminIdentity | null;
  isLoading: boolean;
  login: (data: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Context = createContext<AdminAuth | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [isLoading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const response = await adminApi.get<AdminIdentity>("/me");
    setAdmin(response.data);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("admin_token")) {
      setLoading(false);
      return;
    }
    refresh()
      .catch(() => setAdmin(null))
      .finally(() => setLoading(false));
  }, [refresh]);

  async function login(data: Record<string, string>) {
    const response = await adminApi.post<{
      admin: AdminIdentity;
      token: string;
    }>("/login", data);
    localStorage.setItem("admin_token", response.data.token);
    setAdmin(response.data.admin);
  }

  async function logout() {
    try {
      await adminApi.post("/logout");
    } finally {
      localStorage.removeItem("admin_token");
      setAdmin(null);
    }
  }

  return (
    <Context.Provider value={{ admin, isLoading, login, logout, refresh }}>
      {children}
    </Context.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(Context);
  if (!context) throw new Error("Missing administrator authentication provider");
  return context;
}
