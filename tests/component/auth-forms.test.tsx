import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BusinessLoginForm, ClientLoginForm } from "../../src/ui/auth/AuthForms";

describe("auth login forms", () => {
  it("renders the business login form with owner and staff modes", () => {
    const html = renderToStaticMarkup(<BusinessLoginForm />);

    expect(html).toContain("Chủ salon");
    expect(html).toContain("Nhân viên");
    expect(html).toContain("Email chủ salon");
    expect(html).toContain("Mật khẩu");
    expect(html).toContain("Đăng nhập");
  });

  it("renders the client login form with email and password fields", () => {
    const html = renderToStaticMarkup(<ClientLoginForm />);

    expect(html).toContain("Email");
    expect(html).toContain("Mật khẩu");
    expect(html).toContain("Đăng nhập");
  });
});

