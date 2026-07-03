import Link from "next/link";
import { Search } from "lucide-react";
import { listPublicSalons } from "@/src/server/client/context";
import { Badge } from "@/src/ui/components/Badge";
import { Button } from "@/src/ui/components/Button";
import { EmptyState } from "@/src/ui/components/EmptyState";

const shortcuts = [
  {
    href: "/client/appointments",
    label: "Lịch hẹn",
    description: "Xem lịch sắp tới"
  },
  {
    href: "/client/shop",
    label: "Shop",
    description: "Sản phẩm chăm sóc"
  },
  {
    href: "/client/journal",
    label: "Journal",
    description: "Lịch sử làm đẹp"
  }
];

export default async function ClientHomePage() {
  const salons = await listPublicSalons();

  return (
    <section className="client-page" aria-labelledby="client-home-title">
      <div className="client-page__header">
        <div>
          <p className="eyebrow">Client App</p>
          <h1 id="client-home-title">Tìm salon và dịch vụ</h1>
          <p>Khám phá salon công khai, xem dịch vụ nổi bật và vào nhanh lịch hẹn.</p>
        </div>
      </div>

      <form action="/client/salons" className="client-search" role="search">
        <label className="client-search__field">
          <span>Tìm salon hoặc dịch vụ</span>
          <input name="q" placeholder="Gel nails, spa, eyelash..." />
        </label>
        <Button leadingIcon={<Search aria-hidden="true" size={18} />} type="submit">
          Tìm
        </Button>
      </form>

      <div className="client-shortcuts" aria-label="Lối tắt khách hàng">
        {shortcuts.map((shortcut) => (
          <Link className="client-shortcut" href={shortcut.href} key={shortcut.href}>
            <strong>{shortcut.label}</strong>
            <span>{shortcut.description}</span>
          </Link>
        ))}
      </div>

      <section className="client-section" aria-labelledby="client-featured-salons-title">
        <div className="client-section__header">
          <div>
            <h2 id="client-featured-salons-title">Salon gợi ý</h2>
            <p>Dữ liệu salon công khai từ hệ thống.</p>
          </div>
          <Link className="ui-button ui-button--secondary ui-button--md" href="/client/salons">
            Xem tất cả
          </Link>
        </div>
        {salons.length === 0 ? (
          <EmptyState
            description="Chưa có salon công khai để hiển thị."
            title="Chưa có salon"
          />
        ) : (
          <div className="client-salon-grid">
            {salons.slice(0, 3).map((salon) => (
              <article className="client-salon-card" key={salon.id}>
                <div>
                  <div className="client-salon-card__title">
                    <h2>{salon.name}</h2>
                    <Badge tone="success">{salon.openLabel}</Badge>
                  </div>
                  <p>{salon.address}</p>
                </div>
                <div className="client-salon-card__meta">
                  <span>{salon.rating} sao</span>
                  <span>{salon.reviewCount} đánh giá</span>
                  <span>{salon.priceRange}</span>
                </div>
                <div className="client-tag-list" aria-label={`Dịch vụ nổi bật của ${salon.name}`}>
                  {salon.topServices.map((service) => (
                    <span key={service}>{service}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
