import Link from "next/link";
import { listPublicSalons } from "@/src/server/client/context";
import { Badge } from "@/src/ui/components/Badge";
import { Card } from "@/src/ui/components/Card";
import { EmptyState } from "@/src/ui/components/EmptyState";

export default async function ClientSalonsPage() {
  const salons = await listPublicSalons();

  return (
    <section className="client-page" aria-labelledby="client-salons-title">
      <div className="client-page__header">
        <div>
          <p className="eyebrow">Khám phá</p>
          <h1 id="client-salons-title">Salon công khai</h1>
          <p>Danh sách salon đang hiển thị cho khách hàng.</p>
        </div>
      </div>

      {salons.length === 0 ? (
        <EmptyState
          action={
            <Link className="ui-button ui-button--secondary ui-button--md" href="/client">
              Về trang tìm
            </Link>
          }
          description="Chưa có salon công khai để hiển thị."
          title="Chưa có salon"
        />
      ) : (
        <div className="client-salon-list">
          {salons.map((salon) => (
            <Card
              action={<Badge tone="info">{salon.priceRange}</Badge>}
              description={salon.address}
              key={salon.id}
              title={salon.name}
            >
              <div className="client-salon-detail">
                <div className="client-salon-card__meta">
                  <span>{salon.openLabel}</span>
                  <span>{salon.rating} sao</span>
                  <span>{salon.reviewCount} đánh giá</span>
                </div>
                <div className="client-tag-list" aria-label={`Dịch vụ nổi bật của ${salon.name}`}>
                  {salon.topServices.map((service) => (
                    <span key={service}>{service}</span>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
