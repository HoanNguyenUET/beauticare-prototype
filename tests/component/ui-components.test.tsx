import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "../../src/ui/components/Button";
import { Dialog } from "../../src/ui/components/Dialog";
import { Input } from "../../src/ui/components/Input";

describe("shared UI components", () => {
  it("renders Button variants with a stable button class", () => {
    const html = renderToStaticMarkup(
      <Button type="submit" variant="danger">
        Xóa
      </Button>
    );

    expect(html).toContain("ui-button");
    expect(html).toContain("ui-button--danger");
    expect(html).toContain("type=\"submit\"");
    expect(html).toContain("Xóa");
  });

  it("connects Input label, hint, and inline error", () => {
    const html = renderToStaticMarkup(
      <Input
        error="Email không đúng định dạng."
        hint="Dùng email của chủ salon."
        label="Email"
        name="ownerEmail"
        required
        type="email"
      />
    );

    expect(html).toContain("for=\"ownerEmail\"");
    expect(html).toContain("id=\"ownerEmail\"");
    expect(html).toContain("aria-invalid=\"true\"");
    expect(html).toContain("role=\"alert\"");
    expect(html).toContain("Email không đúng định dạng.");
  });

  it("renders Dialog with accessible modal attributes", () => {
    const html = renderToStaticMarkup(
      <Dialog description="Kiểm tra lại trước khi lưu." open title="Lưu thay đổi?">
        Nội dung dialog
      </Dialog>
    );

    expect(html).toContain("role=\"dialog\"");
    expect(html).toContain("aria-modal=\"true\"");
    expect(html).toContain("Lưu thay đổi?");
    expect(html).toContain("Kiểm tra lại trước khi lưu.");
    expect(html).toContain("Đóng");
  });
});
