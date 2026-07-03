import Link from "next/link";
import { BusinessLoginForm } from "@/src/ui/auth/AuthForms";

export default function BusinessLoginPage() {
  return (
    <main className="auth-shell" aria-labelledby="business-login-title">
      <section className="auth-panel">
        <p className="eyebrow">Business App</p>
        <h1 id="business-login-title">Đăng nhập salon</h1>
        <p className="intro">Chủ salon dùng email. Nhân viên dùng tên đăng nhập được salon cấp.</p>
        <BusinessLoginForm />
        <div className="auth-links">
          <Link className="text-link" href="/business/register">
            Đăng ký salon
          </Link>
          <Link className="text-link" href="/">
            Quay lại
          </Link>
        </div>
      </section>
    </main>
  );
}
