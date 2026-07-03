import { redirect } from "next/navigation";
import Link from "next/link";
import { getClientAuthContextFromCookies } from "@/src/server/auth/context";
import { EmptyState } from "@/src/ui/components/EmptyState";

export default async function ClientJournalPage() {
  const context = await getClientAuthContextFromCookies();

  if (!context) {
    redirect("/client/login");
  }

  return (
    <section className="client-page" aria-labelledby="client-journal-title">
      <div className="client-page__header">
        <div>
          <p className="eyebrow">Journal</p>
          <h1 id="client-journal-title">Nhật ký làm đẹp</h1>
          <p>{context.account.name}</p>
        </div>
      </div>

      <EmptyState
        action={
          <Link className="ui-button ui-button--secondary ui-button--md" href="/client">
            Khám phá salon
          </Link>
        }
        description="Nhật ký làm đẹp đang trống."
        title="Chưa có lịch sử"
      />
    </section>
  );
}
