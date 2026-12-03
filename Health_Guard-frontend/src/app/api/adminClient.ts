import axios from "axios";

/**
 * Administrator requests use their own token (admin_token) and their own
 * client, so a Client/Analyst session can never borrow an administrator
 * token or vice versa.
 */
const adminApi = axios.create({
  baseURL: "/api/admin",
  headers: { Accept: "application/json" },
  timeout: 30000,
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("admin_token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

function clearAdminSession() {
  localStorage.removeItem("admin_token");
  if (!window.location.pathname.startsWith("/admin/login")) {
    const next = encodeURIComponent(
      window.location.pathname + window.location.search,
    );
    window.location.assign("/admin/login?next=" + next);
  }
}

adminApi.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      localStorage.getItem("admin_token")
    ) {
      clearAdminSession();
    }
    return Promise.reject(error);
  },
);

export default adminApi;
