import { redirect } from "next/navigation";
import { getClientAuthContextFromCookies } from "@/src/server/auth/context";
import { LogoutButton } from "@/src/ui/auth/AuthForms";

export default async function ClientAccountPage() {
  const context = await getClientAuthContextFromCookies();

  if (!context) {
    redirect("/client/login");
  }

  return (
    <main className="app-shell" aria-labelledby="client-account-title">
      <section className="app-panel">
        <div className="app-header">
          <div>
            <p className="eyebrow">Khách hàng</p>
            <h1 id="client-account-title">Tài khoản của tôi</h1>
            <p className="intro">Thông tin đăng nhập và hồ sơ khách hàng.</p>
          </div>
          <LogoutButton fallbackPath="/client/login" />
        </div>
        <dl className="summary-grid">
          <div>
            <dt>Tên</dt>
            <dd>{context.account.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{context.account.email}</dd>
          </div>
          <div>
            <dt>Số điện thoại</dt>
            <dd>{context.account.phone ?? "Chưa thêm"}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}

