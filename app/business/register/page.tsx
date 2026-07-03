import Link from "next/link";
import { OwnerRegisterForm } from "@/src/ui/auth/AuthForms";

export default function BusinessRegisterPage() {
  return (
    <main className="auth-shell" aria-labelledby="business-register-title">
      <section className="auth-panel">
        <p className="eyebrow">Business App</p>
        <h1 id="business-register-title">Đăng ký salon</h1>
        <p className="intro">Tạo tài khoản chủ salon và mã salon tự động.</p>
        <OwnerRegisterForm />
        <div className="auth-links">
          <Link className="text-link" href="/business/login">
            Đã có tài khoản
          </Link>
          <Link className="text-link" href="/">
            Quay lại
          </Link>
        </div>
      </section>
    </main>
  );
}

