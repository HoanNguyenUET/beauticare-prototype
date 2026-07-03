import Link from "next/link";
import { ClientLoginForm } from "@/src/ui/auth/AuthForms";

export default function ClientLoginPage() {
  return (
    <main className="auth-shell" aria-labelledby="client-login-title">
      <section className="auth-panel">
        <p className="eyebrow">Khách hàng</p>
        <h1 id="client-login-title">Đăng nhập khách hàng</h1>
        <p className="intro">Dùng email khách hàng để xem tài khoản và lịch sử làm đẹp.</p>
        <ClientLoginForm />
        <div className="auth-links">
          <Link className="text-link" href="/client/register">
            Tạo tài khoản
          </Link>
          <Link className="text-link" href="/">
            Quay lại
          </Link>
        </div>
      </section>
    </main>
  );
}
