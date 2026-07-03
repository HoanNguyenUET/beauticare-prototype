import Link from "next/link";

const portals = [
  {
    href: "/business/login",
    label: "Business App",
    description: "Dành cho chủ salon và nhân viên vận hành."
  },
  {
    href: "/client",
    label: "Khách hàng",
    description: "Dành cho khách tìm salon, đặt lịch và xem dịch vụ."
  }
];

export default function Home() {
  return (
    <main className="portal-shell" aria-labelledby="portal-title">
      <section className="portal-panel">
        <p className="eyebrow">Beauty Care</p>
        <h1 id="portal-title">Chọn khu vực bạn muốn vào</h1>
        <p className="intro">Chọn đúng khu vực để tiếp tục.</p>
        <div className="portal-actions" aria-label="Chọn portal">
          {portals.map((portal) => (
            <Link className="portal-button" href={portal.href} key={portal.href}>
              <span className="portal-button-label">{portal.label}</span>
              <span className="portal-button-description">{portal.description}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
