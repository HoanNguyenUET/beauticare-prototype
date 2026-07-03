import { redirect } from "next/navigation";
import Link from "next/link";
import { getClientAuthContextFromCookies } from "@/src/server/auth/context";
import { EmptyState } from "@/src/ui/components/EmptyState";

export default async function ClientAppointmentsPage() {
  const context = await getClientAuthContextFromCookies();

  if (!context) {
    redirect("/client/login");
  }

  return (
    <section className="client-page" aria-labelledby="client-appointments-title">
      <div className="client-page__header">
        <div>
          <p className="eyebrow">Lịch hẹn</p>
          <h1 id="client-appointments-title">Lịch của tôi</h1>
          <p>{context.account.name}</p>
        </div>
      </div>

      <EmptyState
        action={
          <Link className="ui-button ui-button--primary ui-button--md" href="/client">
            Tìm salon
          </Link>
        }
        description="Bạn chưa có lịch hẹn nào."
        title="Chưa có lịch hẹn"
      />
    </section>
  );
}
