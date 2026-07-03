import Link from "next/link";

export default function BusinessLoginPage() {
  return (
    <main className="auth-shell" aria-labelledby="business-login-title">
      <section className="auth-panel">
        <p className="eyebrow">Business App</p>
        <h1 id="business-login-title">Đăng nhập salon</h1>
        <p className="intro">Khu vực đăng nhập cho chủ salon và nhân viên.</p>
        <Link className="secondary-link" href="/">
          Quay lại
        </Link>
      </section>
    </main>
  );
}
