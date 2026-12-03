import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function login(page: Page, role: string) {
  await page.goto("/");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`${role}@e2e.example.test`);
  await page
    .getByLabel("Password", { exact: true })
    .fill("E2E-only-password-2026");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/claims$/);
}

async function loginAdmin(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Email", { exact: true })
    .fill("admin@e2e.example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("E2E-only-password-2026");
  await page
    .getByRole("button", { name: "Masuk sebagai administrator" })
    .click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("profile details persist and client pages have no axe violations", async ({
  page,
}, testInfo) => {
  await login(page, "client");
  await page.goto("/profile");
  await page.getByLabel("Telepon", { exact: true }).fill("081234567890");
  await page.getByLabel("Tanggal lahir", { exact: true }).fill("1990-02-03");
  await page.getByLabel("Alamat", { exact: true }).fill("Alamat fixture QA");
  await page
    .getByRole("button", { name: "Simpan profil", exact: true })
    .click();
  await expect(
    page.getByText("Profil disimpan", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Telepon", { exact: true })).toHaveValue(
    "081234567890",
  );
  await expect(page.getByLabel("Tanggal lahir", { exact: true })).toHaveValue(
    "1990-02-03",
  );
  await expect(page.getByLabel("Alamat", { exact: true })).toHaveValue(
    "Alamat fixture QA",
  );
  for (const path of ["/profile", "/drafts", "/notifications", "/guide"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(
      page.getByText("Memuat / Loading…", { exact: true }),
    ).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath(path.slice(1) + "-390.png"),
      fullPage: true,
    });
  }
});

test("admin portal is separate, persists catalogs and stays responsive", async ({
  page,
}, testInfo) => {
  const code = `QA-PROVIDER-${testInfo.retry}`;
  await loginAdmin(page);
  await expect(
    page.getByRole("heading", { name: "Ikhtisar operasional", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Memuat / Loading…", { exact: true }),
  ).toHaveCount(0);

  // The normal portal never exposes administrator navigation.
  await page.goto("/claims");
  await expect(
    page.getByRole("link", { name: "Administrasi", exact: true }),
  ).toHaveCount(0);

  await page.goto("/admin/catalogs");
  await expect(
    page.getByRole("heading", { name: "Katalog layanan", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Kode", { exact: true }).fill(code);
  await page.getByLabel("Nama", { exact: true }).fill("QA Fixture Hospital");
  await page
    .getByLabel("Alamat", { exact: true })
    .fill("Alamat provider fixture");
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await expect(page.getByText(code, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(code, { exact: true })).toBeVisible();

  await page.goto("/admin/users");
  await expect(
    page.getByRole("heading", { name: "Akun Klien & Analis", exact: true }),
  ).toBeVisible();
  const userPages = page.getByRole("navigation", {
    name: "Halaman pengguna",
    exact: true,
  });
  await expect(
    userPages.getByRole("button", { name: "Halaman sebelumnya" }),
  ).toBeDisabled();

  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin/catalogs");
    await expect(
      page.getByRole("heading", { name: "Katalog layanan", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath(`admin-${width}.png`),
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "User pages", exact: true }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("administrator invites a client who can then sign in and submit", async ({
  page,
  browser,
}) => {
  await loginAdmin(page);
  await page.goto("/admin/users");
  const email = `invited-${Date.now()}@e2e.example.test`;
  await page.getByLabel("Peran undangan").selectOption("client");
  await page.getByLabel("Email penerima undangan").fill(email);
  await page.getByRole("button", { name: "Buat undangan" }).click();
  const link = page.getByLabel("Invitation link");
  await expect(link).toHaveValue(/accept-invitation\?token=/);

  const context = await browser.newContext();
  try {
    const client = await context.newPage();
    await client.goto(await link.inputValue());
    await client.getByLabel("Nama lengkap").fill("Invited patient");
    await client
      .getByLabel("Password", { exact: true })
      .fill("Invited-only-password-2026");
    await client
      .getByLabel("Konfirmasi password")
      .fill("Invited-only-password-2026");
    await client
      .getByRole("button", { name: "Terima undangan", exact: true })
      .click();
    await expect(
      client.getByText("Akun siap. Silakan masuk dan lengkapi profil Anda."),
    ).toBeVisible();
    await client.goto("/");
    await client.getByLabel("Email", { exact: true }).fill(email);
    await client
      .getByLabel("Password", { exact: true })
      .fill("Invited-only-password-2026");
    await client.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(client).toHaveURL(/\/claims$/);
    await client.goto("/profile");
    await client
      .getByLabel("Tanggal lahir", { exact: true })
      .fill("1994-05-06");
    await client.getByRole("button", { name: "Simpan profil" }).click();
    await expect(
      client.getByText("Profil disimpan", { exact: true }),
    ).toBeVisible();
    await client.goto("/claims/new");
    await expect(client.getByLabel("Tanggal lahir pasien")).toHaveValue(
      "1994-05-06",
    );
    await client.goto("/guide");
    await expect(
      client.getByRole("heading", { name: "Panduan klien" }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
