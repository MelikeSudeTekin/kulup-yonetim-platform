import { expect, test } from "@playwright/test";

test.describe("Core platform E2E flows", () => {
  test("public pages render with Turkish headings and security headers", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");

    await expect(
      page.getByRole("heading", { level: 1 }),
    ).toContainText("Üniversite kulüplerini keşfet");

    await page.getByRole("link", { name: "Kullanım Koşulları" }).click();
    await expect(page).toHaveURL(/\/kullanim-kosullari/);

    await page.getByRole("link", { name: /Gizlilik/ }).click();
    await expect(page).toHaveURL(/\/gizlilik/);
  });

  test("protected routes redirect unauthenticated users to /giris", async ({
    page,
  }) => {
    for (const route of ["/yonetim", "/bildirimler", "/koordinator", "/admin"]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/giris/);
    }
  });

  test("login and registration forms expose accessible controls", async ({
    page,
  }) => {
    await page.goto("/giris");
    await expect(page.getByLabel("E-posta Adresi")).toBeVisible();
    await expect(page.getByLabel("Parola", { exact: true })).toBeVisible();

    await page.goto("/kayit");
    await expect(page.getByLabel("Ad Soyad")).toBeVisible();
    await expect(page.getByLabel("Üniversite E-posta Adresi")).toBeVisible();
  });
});
