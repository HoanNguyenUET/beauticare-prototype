import { redirect } from "next/navigation";
import { getClientAuthContextFromCookies } from "@/src/server/auth/context";
import { LogoutButton } from "@/src/ui/auth/AuthForms";
import { Badge } from "@/src/ui/components/Badge";
import { Card } from "@/src/ui/components/Card";
import { EmptyState } from "@/src/ui/components/EmptyState";

export default async function ClientAccountPage() {
  const context = await getClientAuthContextFromCookies();

  if (!context) {
    redirect("/client/login");
  }

  return (
    <section className="client-page" aria-labelledby="client-account-title">
      <div className="client-page__header">
        <div>
          <p className="eyebrow">Tài khoản</p>
          <h1 id="client-account-title">Tài khoản của tôi</h1>
          <p>Thông tin khách hàng và hồ sơ cá nhân.</p>
        </div>
        <LogoutButton fallbackPath="/client/login" />
      </div>

      <div className="client-account-grid">
        <Card title="Hồ sơ khách hàng">
          <dl className="client-profile-list">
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
        </Card>

        <Card action={<Badge tone="info">Tại quầy</Badge>} title="Hóa đơn">
          <EmptyState
            description="Bạn chưa có hóa đơn nào."
            title="Chưa có hóa đơn"
          />
        </Card>
      </div>
    </section>
  );
}
