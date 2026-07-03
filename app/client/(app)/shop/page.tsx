import { Badge } from "@/src/ui/components/Badge";
import { Button } from "@/src/ui/components/Button";
import { Card } from "@/src/ui/components/Card";

const products = [
  {
    id: "cuticle-oil",
    name: "Cuticle Oil",
    category: "Chăm sóc móng",
    price: "$12.00",
    salon: "Luxury Nails"
  },
  {
    id: "hair-mask",
    name: "Hair Mask",
    category: "Chăm sóc tóc",
    price: "$24.00",
    salon: "Luxury Nails"
  },
  {
    id: "lash-serum",
    name: "Lash Serum",
    category: "Eyelash",
    price: "$18.00",
    salon: "Luxury Nails"
  }
];

export default function ClientShopPage() {
  return (
    <section className="client-page" aria-labelledby="client-shop-title">
      <div className="client-page__header">
        <div>
          <p className="eyebrow">Shop</p>
          <h1 id="client-shop-title">Sản phẩm chăm sóc</h1>
          <p>Sản phẩm công khai từ salon. Giỏ hàng chưa mở trong bản này.</p>
        </div>
      </div>

      <div className="client-product-grid">
        {products.map((product) => (
          <Card
            action={<Badge tone="neutral">{product.category}</Badge>}
            description={product.salon}
            key={product.id}
            title={product.name}
          >
            <div className="client-product-card">
              <strong>{product.price}</strong>
              <Button disabled variant="secondary">
                Sắp có
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
