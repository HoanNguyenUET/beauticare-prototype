import Link from "next/link";

export default function ClientLoginPage() {
  return (
    <main className="auth-shell" aria-labelledby="client-login-title">
      <section className="auth-panel">
        <p className="eyebrow">Khách hàng</p>
        <h1 id="client-login-title">Đăng nhập khách hàng</h1>
        <p className="intro">Khu vực đăng nhập dành cho khách hàng.</p>
        <Link className="secondary-link" href="/">
          Quay lại
        </Link>
      </section>
    </main>
  );
}
