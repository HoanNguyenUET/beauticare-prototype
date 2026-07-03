import Link from "next/link";
import { ClientRegisterForm } from "@/src/ui/auth/AuthForms";

export default function ClientRegisterPage() {
  return (
    <main className="auth-shell" aria-labelledby="client-register-title">
      <section className="auth-panel">
        <p className="eyebrow">Khách hàng</p>
        <h1 id="client-register-title">Tạo tài khoản</h1>
        <p className="intro">Đăng ký bằng email để theo dõi lịch hẹn và hóa đơn.</p>
        <ClientRegisterForm />
        <div className="auth-links">
          <Link className="text-link" href="/client/login">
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

