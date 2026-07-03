import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ClientShell } from "../../src/ui/client/ClientShell";
import type { ClientShellContext } from "../../src/server/client/context";

const navigationMock = vi.hoisted(() => ({
  pathname: "/client"
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationMock.pathname
}));

const context: ClientShellContext = {
  account: null,
  publicSalons: [],
  menu: [
    {
      id: "discover",
      href: "/client",
      label: "Khám phá",
      shortLabel: "Tìm",
      description: "Tìm salon và dịch vụ công khai",
      icon: "search",
      authRequired: false
    },
    {
      id: "appointments",
      href: "/client/appointments",
      label: "Lịch hẹn",
      shortLabel: "Lịch",
      description: "Lịch hẹn của khách hàng",
      icon: "calendar",
      authRequired: true
    },
    {
      id: "shop",
      href: "/client/shop",
      label: "Cửa hàng",
      shortLabel: "Shop",
      description: "Sản phẩm chăm sóc sau dịch vụ",
      icon: "shop",
      authRequired: false
    },
    {
      id: "journal",
      href: "/client/journal",
      label: "Nhật ký",
      shortLabel: "Journal",
      description: "Lịch sử làm đẹp của khách hàng",
      icon: "journal",
      authRequired: true
    },
    {
      id: "account",
      href: "/client/account",
      label: "Tài khoản",
      shortLabel: "Tài khoản",
      description: "Hồ sơ khách hàng",
      icon: "account",
      authRequired: true
    }
  ]
};

describe("ClientShell navigation", () => {
  it("renders desktop and mobile client navigation labels", () => {
    navigationMock.pathname = "/client";
    const html = renderToStaticMarkup(<ClientShell context={context}>Nội dung</ClientShell>);

    expect(html).toContain("Điều hướng Client App");
    expect(html).toContain("Điều hướng nhanh Client App");
    expect(html).toContain("Khám phá");
    expect(html).toContain("Tìm");
    expect(html).toContain("Lịch");
    expect(html).toContain("Shop");
    expect(html).toContain("Journal");
    expect(html).toContain("Tài khoản");
  });

  it("marks the active menu item with aria-current", () => {
    navigationMock.pathname = "/client/shop";
    const html = renderToStaticMarkup(<ClientShell context={context}>Nội dung</ClientShell>);

    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*href="\/client\/shop"/);
  });

  it("does not render Business App menu labels", () => {
    navigationMock.pathname = "/client";
    const html = renderToStaticMarkup(<ClientShell context={context}>Nội dung</ClientShell>);

    expect(html).not.toContain("Nhân viên");
    expect(html).not.toContain("Bộ đàm");
    expect(html).not.toContain("Doanh thu");
  });
});
