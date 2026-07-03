import Link from "next/link";
import { BusinessChangePasswordForm } from "@/src/ui/auth/AuthForms";

export default function BusinessChangePasswordPage() {
  return (
    <main className="auth-shell" aria-labelledby="business-change-password-title">
      <section className="auth-panel">
        <p className="eyebrow">Tài khoản nhân viên</p>
        <h1 id="business-change-password-title">Đổi mật khẩu</h1>
        <p className="intro">Tạo mật khẩu riêng của bạn trước khi vào màn hình làm việc.</p>
        <BusinessChangePasswordForm />
        <div className="auth-links">
          <Link className="text-link" href="/business/login">
            Quay lại đăng nhập
          </Link>
        </div>
      </section>
    </main>
  );
}

