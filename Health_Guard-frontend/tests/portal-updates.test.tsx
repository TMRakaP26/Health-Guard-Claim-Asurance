import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { toast } from "sonner";
import api from "../src/app/api/client";
import { useAuth } from "../src/app/state/AuthContext";
import { ClaimForm } from "../src/app/portal/ClaimForm";
import { ClaimDetail } from "../src/app/portal/ClaimDetail";
import { Profile } from "../src/app/portal/Profile";
import { Guide } from "../src/app/portal/Guide";
import { AuthPage } from "../src/app/portal/AuthPage";
import { Shell } from "../src/app/portal/Shell";
import { Admin } from "../src/app/portal/Admin";
import type { User } from "../src/app/portal/types";

vi.mock("../src/app/api/client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
  },
}));
vi.mock("../src/app/state/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("sonner", () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() },
}));
const claim = {
  id: 1,
  claim_id: "CLM-2026-001",
  user_id: 1,
  assigned_to: 2,
  client_name: "Patient",
  patient_date_of_birth: "1980-02-01",
  provider_name: "Hospital",
  type: "Rawat jalan",
  amount: "2000000",
  approved_amount: null,
  status: "Pending",
  documents: [{ id: 1, file_name: "evidence.png", mime_type: "image/png" }],
  date_submitted: "2026-01-01",
  sla_due_at: "2026-01-04",
};
function asRole(role: User["role"] = "client", extra = {}) {
  vi.mocked(useAuth).mockReturnValue({
    user: {
      id: role === "analyst" ? 2 : 1,
      name: "Patient",
      email: "patient@example.test",
      role,
      date_of_birth: "1990-01-02",
      ...extra,
    } as User,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  });
}
function mount(element: React.ReactNode, path = "/claims/new") {
  const router = createMemoryRouter(
    [
      { path: "/claims/:id", element },
      { path: "/claims/new", element },
      { path: "/profile", element },
      { path: "/", element },
      { path: "/register", element },
      { path: "/guide", element },
      {
        path: "/admin",
        element: path === "/admin" ? element : <p>Admin destination</p>,
      },
    ],
    { initialEntries: [path] },
  );
  const view = render(<RouterProvider router={router} />);
  return { ...view, router };
}
beforeEach(() => {
  vi.resetAllMocks();
  asRole();
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
  URL.createObjectURL = vi.fn(() => "blob:private-document");
  URL.revokeObjectURL = vi.fn();
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data:
      url === "/catalog" || url === "/admin/catalog"
        ? {
            providers: [],
            categories: [],
            features: {},
            max_amount: 99999999.99,
          }
        : String(url).endsWith("/download")
          ? new Blob(["image"], { type: "image/png" })
          : String(url).includes("document-requests")
            ? []
            : String(url).includes("/history?") ||
                String(url).startsWith("/deletion-requests") ||
                String(url).startsWith("/admin/users")
              ? { data: [], last_page: 1 }
              : String(url).startsWith("/claims/")
                ? claim
                : { data: [], last_page: 1 },
  }));
  vi.mocked(api.post).mockResolvedValue({ data: {} });
  vi.mocked(api.patch).mockResolvedValue({ data: {} });
});

it("waits for the service catalog before advancing an existing claim", async () => {
  let resolveCatalog!: (value: { data: unknown }) => void;
  const fallback = vi.mocked(api.get).getMockImplementation()!;
  vi.mocked(api.get).mockImplementation((url, config) =>
    url === "/catalog"
      ? new Promise((resolve) => {
          resolveCatalog = resolve;
        })
      : fallback(url, config),
  );
  mount(<ClaimForm />, "/claims/CLM-2026-001");
  await waitFor(() =>
    expect(screen.getByLabelText("Tanggal lahir pasien")).toHaveValue(
      "1980-02-01",
    ),
  );
  expect(screen.getByRole("button", { name: "Lanjut" })).toBeDisabled();
  await act(async () =>
    resolveCatalog({
      data: {
        providers: [],
        categories: [{ name: "Outpatient" }],
        features: {},
      },
    }),
  );
  expect(screen.getByRole("button", { name: "Lanjut" })).toBeEnabled();
});

it("fills birth date when profile arrives without replacing a manually edited patient", async () => {
  asRole("client", { date_of_birth: null });
  const view = mount(<ClaimForm />);
  expect(screen.getByLabelText("Tanggal lahir pasien")).toHaveValue("");
  asRole();
  view.rerender(<RouterProvider router={view.router} />);
  await waitFor(() =>
    expect(screen.getByLabelText("Tanggal lahir pasien")).toHaveValue(
      "1990-01-02",
    ),
  );
  fireEvent.change(screen.getByLabelText("Tanggal lahir pasien"), {
    target: { value: "2001-03-04" },
  });
  asRole("client", { date_of_birth: "1995-06-07" });
  view.rerender(<RouterProvider router={view.router} />);
  expect(screen.getByLabelText("Tanggal lahir pasien")).toHaveValue(
    "2001-03-04",
  );
});

it("preserves the original patient birth date when editing a claim", async () => {
  mount(<ClaimForm />, "/claims/CLM-2026-001");
  await waitFor(() =>
    expect(screen.getByLabelText("Tanggal lahir pasien")).toHaveValue(
      "1980-02-01",
    ),
  );
});

it("restricts services to a dropdown and filters editable disease suggestions", async () => {
  mount(<ClaimForm />);
  await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
  const service = screen.getByRole("combobox", { name: "Jenis layanan" });
  expect(service.tagName).toBe("SELECT");
  await userEvent.selectOptions(service, "Rawat jalan");
  expect(service).toHaveValue("Rawat jalan");
  const disease = screen.getByRole("combobox", { name: "Penyakit" });
  await userEvent.type(disease, "demam");
  expect(screen.getAllByRole("option", { name: /Demam/ })).toHaveLength(2);
  expect(
    screen.queryByRole("option", { name: "Asma" }),
  ).not.toBeInTheDocument();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(disease).toHaveValue("Demam berdarah");
  await userEvent.clear(disease);
  await userEvent.type(disease, "Diagnosis pada dokumen");
  expect(disease).toHaveValue("Diagnosis pada dokumen");
  expect(screen.getByRole("status")).toHaveTextContent("Tidak ada saran");
});

it.each([
  ["client", "ID Client", "CL-000001"],
  ["analyst", "ID Analyst", "AN-000002"],
  ["admin", "ID User", "USR-000001"],
] as const)(
  "shows the locked %s identifier without BPJS",
  async (role, label, value) => {
    asRole(role);
    await act(async () => {
      mount(<Profile />, "/profile");
    });
    expect(screen.getByLabelText(new RegExp(label))).toHaveValue(value);
    expect(screen.getByLabelText(new RegExp(label))).toHaveAttribute(
      "readonly",
    );
    expect(screen.queryByLabelText(/BPJS/)).not.toBeInTheDocument();
    if (role !== "client")
      expect(screen.queryByText("ID Client")).not.toBeInTheDocument();
  },
);

it("formats a partial amount and submits the unformatted decimal", async () => {
  asRole("analyst");
  mount(<ClaimDetail />, "/claims/CLM-2026-001");
  await userEvent.selectOptions(
    await screen.findByLabelText("Status"),
    "Partially Approved",
  );
  const input = screen.getByLabelText("Nominal disetujui (IDR)");
  await userEvent.type(input, "1500000,50");
  expect(input).toHaveValue("1.500.000,50");
  await userEvent.click(
    screen.getByRole("button", { name: "Tinjau keputusan" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Konfirmasi & simpan" }),
  );
  expect(api.patch).toHaveBeenCalledWith(
    "/claims/CLM-2026-001/status",
    expect.objectContaining({ approved_amount: "1500000.50" }),
  );
});

it.each(["image/png", "application/pdf"])(
  "previews private %s inline without a dialog and releases its URL on unmount",
  async (mime) => {
    const fallback = vi.mocked(api.get).getMockImplementation()!;
    vi.mocked(api.get).mockImplementation(async (...args) =>
      String(args[0]).endsWith("/download")
        ? { data: new Blob(["document"], { type: mime }) }
        : fallback(...args),
    );
    const { container, unmount } = mount(
      <ClaimDetail />,
      "/claims/CLM-2026-001",
    );
    await waitFor(() =>
      expect(
        container.querySelector(
          mime === "application/pdf" ? "iframe" : ".document-preview-image",
        ),
      ).toBeInTheDocument(),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith(
      "/claims/CLM-2026-001/documents/1/download",
      expect.objectContaining({ responseType: "blob" }),
    );
    expect(
      container.querySelector(
        mime === "application/pdf" ? "iframe" : ".document-preview-image",
      ),
    ).toHaveAttribute("src", "blob:private-document");
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:private-document");
  },
);

it("separates analyst guidance and redirects administrators", async () => {
  asRole("analyst");
  const view = mount(<Guide />, "/guide");
  expect(
    screen.getByRole("heading", { name: "Panduan analis" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "4. Catat keputusan" }),
  ).toBeInTheDocument();
  view.unmount();
  asRole("admin");
  mount(<Guide />, "/guide");
  expect(await screen.findByText("Admin destination")).toBeInTheDocument();
});

it("removes the login 2FA field and challenges only after credentials are checked", async () => {
  const login = vi
    .fn()
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 422,
        data: { errors: { two_factor_code: ["Required"] } },
      },
    })
    .mockResolvedValueOnce(undefined);
  vi.mocked(useAuth).mockReturnValue({
    ...vi.mocked(useAuth)(),
    user: null,
    login,
  });
  mount(<AuthPage />, "/");
  expect(
    screen.queryByLabelText(/2FA|Kode verifikasi/),
  ).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Email"), "patient@example.test");
  await userEvent.type(
    screen.getByLabelText("Password", { exact: true }),
    "test-password",
  );
  await userEvent.click(screen.getByRole("button", { name: /^Masuk$/ }));
  await userEvent.type(
    await screen.findByLabelText("Kode verifikasi"),
    "123456",
  );
  await userEvent.click(screen.getByRole("button", { name: "Verifikasi" }));
  expect(login).toHaveBeenLastCalledWith({
    email: "patient@example.test",
    password: "test-password",
    two_factor_code: "123456",
  });
});

it("registers in three steps and keeps values between them", async () => {
  const register = vi.fn().mockResolvedValue(undefined);
  vi.mocked(useAuth).mockReturnValue({
    ...vi.mocked(useAuth)(),
    user: null,
    register,
  });
  mount(<AuthPage />, "/register");
  expect(
    screen.queryByLabelText("Password", { exact: true }),
  ).not.toBeInTheDocument();
  await userEvent.type(
    screen.getByLabelText("Nama lengkap"),
    "New Patient",
  );
  await userEvent.type(screen.getByLabelText("Email"), "new@example.test");
  await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
  await userEvent.type(
    screen.getByLabelText("Tanggal lahir (opsional)"),
    "1992-03-04",
  );
  await userEvent.type(
    screen.getByLabelText("BPJS (opsional)"),
    "1234567890",
  );
  await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
  await userEvent.type(
    screen.getByLabelText("Password", { exact: true }),
    "test-password",
  );
  await userEvent.type(
    screen.getByLabelText("Konfirmasi password"),
    "test-password",
  );
  await userEvent.click(screen.getByRole("button", { name: "Buat akun" }));
  expect(register).toHaveBeenCalledWith({
    name: "New Patient",
    email: "new@example.test",
    username: "",
    phone: "",
    date_of_birth: "1992-03-04",
    bpjs_number: "1234567890",
    address: "",
    password: "test-password",
    password_confirmation: "test-password",
  });
});

it("shows one popup for new notices even when unread count does not change", async () => {
  let latest = 1;
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data:
      url === "/catalog"
        ? { features: {} }
        : url === "/notifications/unread-count"
          ? { count: 1 }
          : {
              data: [
                {
                  id: latest,
                  title: "Updated",
                  body: "Review claim",
                  is_read: false,
                  claim_id: claim.claim_id,
                },
              ],
            },
  }));
  mount(<Shell />);
  await waitFor(() =>
    expect(api.get).toHaveBeenCalledWith(
      "/notifications?per_page=50",
      expect.anything(),
    ),
  );
  expect(toast.info).not.toHaveBeenCalled();
  latest = 2;
  await act(async () => {
    window.dispatchEvent(new Event("healthguard:notifications-changed"));
  });
  await waitFor(() => expect(toast.info).toHaveBeenCalledTimes(1));
  await act(async () => {
    window.dispatchEvent(new Event("healthguard:notifications-changed"));
  });
  expect(toast.info).toHaveBeenCalledTimes(1);
});

it("allows admin to choose client invitation", async () => {
  asRole("admin");
  vi.mocked(api.post).mockResolvedValue({
    data: {
      invitation_url: "https://example.test/accept-invitation?token=test",
    },
  });
  mount(<Admin />, "/admin");
  await userEvent.selectOptions(
    screen.getByLabelText("Peran undangan"),
    "client",
  );
  await userEvent.type(
    screen.getByLabelText("Email penerima undangan"),
    "invite@example.test",
  );
  await userEvent.click(screen.getByRole("button", { name: "Buat undangan" }));
  expect(api.post).toHaveBeenCalledWith("/admin/invitations", {
    role: "client",
    email: "invite@example.test",
  });
});
