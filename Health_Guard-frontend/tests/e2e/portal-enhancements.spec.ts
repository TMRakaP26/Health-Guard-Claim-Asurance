import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const password = "E2E-only-password-2026";
async function login(page: Page, role: string) {
  await page.goto("/");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`${role}@e2e.example.test`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/claims$/);
}
async function loginAdmin(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email", { exact: true }).fill("admin@e2e.example.test");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Masuk sebagai administrator", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function accessible(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test("admin manages client and analyst accounts through create, edit and delete", async ({
  page,
}) => {
  await loginAdmin(page);
  await page.goto("/admin/users");
  for (const role of ["client", "analyst"]) {
    const name = `Managed ${role}`;
    const email = `crud-${role}-${Date.now()}@e2e.example.test`;
    await page
      .getByRole("button", { name: "Tambah akun", exact: true })
      .click();
    const editor = page.getByRole("dialog", { name: "Form akun" });
    await editor.getByLabel("Nama lengkap").fill(name);
    await editor.getByLabel("Email", { exact: true }).fill(email);
    await editor.getByLabel("Peran akun").selectOption(role);
    await editor.getByLabel("Password", { exact: true }).fill(password);
    await editor.getByLabel("Konfirmasi password").fill(password);
    await editor.getByRole("button", { name: "Simpan akun" }).click();
    await expect(editor).toHaveCount(0);
    await page.getByLabel("Cari nama / email").fill(email);
    await page
      .getByRole("button", { name: "Edit akun " + name, exact: true })
      .click();
    await expect(editor.getByLabel("Peran akun")).toHaveValue(role);
    await editor.getByLabel("Nama lengkap").fill(name + " edited");
    await editor.getByLabel("Telepon").fill("0812345678");
    if (role === "client") await accessible(page);
    await editor.getByRole("button", { name: "Simpan akun" }).click();
    await expect(editor).toHaveCount(0);
    await page
      .getByRole("button", {
        name: "Hapus akun " + name + " edited",
        exact: true,
      })
      .click();
    const dialog = page.getByRole("dialog", { name: "Hapus akun" });
    await dialog.getByRole("button", { name: "Konfirmasi hapus" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: "Edit akun " + name + " edited",
        exact: true,
      }),
    ).toHaveCount(0);
  }
});

test("theme persists, searchable options and inline previews work, notifications auto-read", async ({
  page,
  browser,
}, testInfo) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mode gelap" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.setViewportSize({ width: 390, height: 844 });
  await accessible(page);
  await page.screenshot({
    path: testInfo.outputPath("login-dark-390.png"),
    fullPage: true,
  });
  await login(page, "client");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/claims/new");
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Rumah sakit", exact: true })
    .fill("demo");
  await page
    .getByRole("option", { name: "Demo Clinic (sample only)", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Penyakit", exact: true })
    .fill("demam");
  await expect(page.getByRole("option", { name: /Demam/ })).toHaveCount(2);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("combobox", { name: "Penyakit", exact: true }),
  ).toHaveValue("Demam berdarah");
  await page.getByLabel("Nominal klaim (IDR)").fill("1250000");
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  await expect(page.getByLabel("Jenis layanan", { exact: true })).toBeFocused();
  await page
    .getByLabel("Jenis layanan", { exact: true })
    .selectOption("Outpatient");
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  await page.getByLabel("Pilih dokumen pendukung").setInputFiles([
    {
      name: "inline.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",
        "base64",
      ),
    },
    {
      name: "inline.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\nInline preview fixture"),
    },
  ]);
  await expect(
    page.getByRole("img", { name: "inline.png", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByTitle("Pratinjau inline.pdf", { exact: true }),
  ).toBeVisible();
  await accessible(page);
  await page.screenshot({
    path: testInfo.outputPath("upload-dark-390.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page).toHaveURL(/\/claims\/CLM-/);
  const claimUrl = page.url();
  await expect(
    page.getByRole("img", { name: "inline.png", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByTitle("Pratinjau inline.pdf", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 960 });
  await accessible(page);
  await page.screenshot({
    path: testInfo.outputPath("detail-dark-1440.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Mode gelap" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const context = await browser.newContext();
  try {
    const analyst = await context.newPage();
    await login(analyst, "analyst");
    await analyst.goto(claimUrl);
    await analyst.getByRole("button", { name: "Ambil tugas" }).click();
    await expect(
      analyst.getByRole("heading", { name: "Keputusan analis" }),
    ).toBeVisible();
    await page.goto("/notifications");
    await expect(
      page.getByRole("link", { name: "Notifikasi 0", exact: true }),
    ).toBeVisible();
    const token = await page.evaluate(() => localStorage.getItem("auth_token"));
    const count = await page.request.get("/api/notifications/unread-count", {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect((await count.json()).count).toBe(0);
  } finally {
    await context.close();
  }
});
