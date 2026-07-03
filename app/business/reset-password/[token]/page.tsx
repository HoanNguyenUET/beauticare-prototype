import Link from "next/link";
import { ResetPasswordByTokenForm } from "@/src/ui/business/StaffForms";

type ResetPasswordPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function BusinessResetPasswordPage({ params }: ResetPasswordPageProps) {
  const { token } = await params;

  return (
    <main className="auth-shell" aria-labelledby="business-reset-password-title">
      <section className="auth-panel">
        <p className="eyebrow">Tài khoản nhân viên</p>
        <h1 id="business-reset-password-title">Đặt lại mật khẩu</h1>
        <p className="intro">Mã QR hoặc mã text fallback chỉ dùng một lần và hết hạn sau 5 phút.</p>
        <ResetPasswordByTokenForm token={decodeURIComponent(token)} />
        <div className="auth-links">
          <Link className="text-link" href="/business/login">
            Quay lại đăng nhập
          </Link>
        </div>
      </section>
    </main>
  );
}
