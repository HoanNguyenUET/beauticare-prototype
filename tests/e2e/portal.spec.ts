import { expect, test } from "@playwright/test";

test("portal and login placeholders render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Chọn khu vực bạn muốn vào" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Business App/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Khách hàng/ })).toBeVisible();

  await page.goto("/business/login");
  await expect(page.getByRole("heading", { name: "Đăng nhập salon" })).toBeVisible();

  await page.goto("/client/login");
  await expect(page.getByRole("heading", { name: "Đăng nhập khách hàng" })).toBeVisible();
});

test("health endpoint returns ok", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body).toMatchObject({
    status: "ok",
    service: "beauty-care-prototype"
  });
});
