import { expect, test, type Page } from "@playwright/test";
import { AuthPortal, BusinessAccountStatus, PrismaClient } from "@prisma/client";
import { hashPassword } from "../../src/domain/identity/password";

const prisma = new PrismaClient();
const seedPassword = "BeautyCare123!";

test.beforeAll(async () => {
  const passwordHash = await hashPassword(seedPassword);

  await prisma.businessAccount.updateMany({
    where: {
      username: {
        in: ["LN001_lan", "LN001_mai", "LN001_tuan", "LN001_an"]
      }
    },
    data: {
      status: BusinessAccountStatus.ACTIVE,
      passwordChanged: true,
      passwordHash
    }
  });

  await prisma.loginAttempt.deleteMany({
    where: {
      portal: {
        in: [AuthPortal.BUSINESS, AuthPortal.CLIENT]
      }
    }
  });
});

test.afterAll(async () => {
  await prisma.$disconnect();
});

async function loginOwner(page: Page) {
  await page.goto("/business/login");
  await page.getByLabel("Email chủ salon *").fill("owner@luxurynails.example");
  await page.getByLabel("Mật khẩu *").fill(seedPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/business$/);
}

async function loginStaff(page: Page, username: string) {
  await page.goto("/business/login");
  await page.getByRole("button", { name: "Nhân viên" }).click();
  await page.getByLabel("Tên đăng nhập *").fill(username);
  await page.getByLabel("Mật khẩu *").fill(seedPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/business$/);
}

async function loginCustomer(page: Page) {
  await page.goto("/client/login");
  await page.getByLabel("Email *").fill("owner@luxurynails.example");
  await page.getByLabel("Mật khẩu *").fill(seedPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/client\/account$/);
}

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

test("Owner login sees staff menu", async ({ page }) => {
  await loginOwner(page);

  await expect(page.getByRole("link", { name: /^Nhân viên$/ })).toBeVisible();
});

test("Receptionist login does not see staff menu and cannot access staff route", async ({ page }) => {
  await loginStaff(page, "LN001_lan");

  await expect(page.getByRole("link", { name: /^Nhân viên$/ })).toHaveCount(0);

  await page.goto("/business/staff");
  await expect(page.getByRole("heading", { name: "Không có quyền" })).toBeVisible();
  await expect(page.getByText("Chức năng không khả dụng cho vai trò của bạn")).toHaveCount(0);
  await expect(page.getByText(/không khả dụng cho vai trò của bạn/i)).toBeVisible();
});

test("mobile business shell fits 375px width", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await loginOwner(page);

  await expect(page.getByRole("navigation", { name: "Điều hướng nhanh" })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("guest opens client discovery with public salon seed", async ({ page }) => {
  await page.goto("/client");

  await expect(page.getByRole("heading", { name: "Tìm salon và dịch vụ" })).toBeVisible();
  await expect(page.getByText("Luxury Nails").first()).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Điều hướng Client App" })).toBeVisible();
});

test("guest client account redirects to client login", async ({ page }) => {
  await page.goto("/client/account");

  await expect(page).toHaveURL(/\/client\/login$/);
  await expect(page.getByRole("heading", { name: "Đăng nhập khách hàng" })).toBeVisible();
});

test("customer login sees account", async ({ page }) => {
  await loginCustomer(page);

  await expect(page.getByRole("heading", { name: "Tài khoản của tôi" })).toBeVisible();
  await expect(page.getByText("owner@luxurynails.example").first()).toBeVisible();
});

test("mobile client shell shows required bottom navigation", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/client");

  const bottomNav = page.getByRole("navigation", { name: "Điều hướng nhanh Client App" });
  await expect(bottomNav).toBeVisible();
  await expect(bottomNav.getByRole("link", { name: /Tìm/ })).toBeVisible();
  await expect(bottomNav.getByRole("link", { name: /Lịch/ })).toBeVisible();
  await expect(bottomNav.getByRole("link", { name: /Shop/ })).toBeVisible();
  await expect(bottomNav.getByRole("link", { name: /Journal/ })).toBeVisible();
  await expect(bottomNav.getByRole("link", { name: /Tài khoản/ })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(hasHorizontalOverflow).toBe(false);
});
