import Link from "next/link";
import {
  businessRoleLabels,
  getBusinessRoute,
  type BusinessRouteId
} from "@/src/domain/business/navigation";
import { Badge } from "@/src/ui/components/Badge";
import { Card } from "@/src/ui/components/Card";
import { DataList } from "@/src/ui/components/DataTable";
import { EmptyState } from "@/src/ui/components/EmptyState";
import { StatTile } from "@/src/ui/components/StatTile";
import type { BusinessShellContext } from "@/src/server/business/context";

type FeatureContent = {
  title: string;
  description: string;
  stats: Array<{
    label: string;
    value: string;
    hint: string;
  }>;
  workItems: Array<{
    id: string;
    title: string;
    description: string;
    meta?: string;
  }>;
};

const featureContent: Record<BusinessRouteId, FeatureContent> = {
  dashboard: {
    title: "Trang chủ",
    description: "Tình hình vận hành hôm nay",
    stats: [
      { label: "Lịch hẹn hôm nay", value: "8", hint: "3 lịch đang chờ check-in" },
      { label: "Nhân viên trong ca", value: "4", hint: "2 thợ sẵn sàng nhận khách" },
      { label: "Doanh thu tạm tính", value: "$1,250", hint: "Tiền mặt và chuyển khoản" }
    ],
    workItems: [
      {
        id: "walk-in",
        title: "Walk-in lúc 10:30",
        description: "Gel Manicure với Tuan",
        meta: "Cần check-in"
      },
      {
        id: "checkout",
        title: "Lịch vừa hoàn thành",
        description: "Classic Pedicure với khách Lan",
        meta: "Chờ thanh toán"
      },
      {
        id: "break",
        title: "Theo dõi ca làm",
        description: "Một nhân viên đang nghỉ giải lao",
        meta: "12 phút còn lại"
      }
    ]
  },
  staff: {
    title: "Nhân viên",
    description: "Tài khoản, vai trò và trạng thái làm việc",
    stats: [
      { label: "Tài khoản seed", value: "5", hint: "Owner, Manager, Lễ tân, Thợ, Kế toán" },
      { label: "Chờ đổi mật khẩu", value: "4", hint: "Nhân viên mới cần đổi mật khẩu lần đầu" },
      { label: "Vai trò quản trị", value: "2", hint: "Owner và Manager theo quyền được cấp" }
    ],
    workItems: [
      {
        id: "manager",
        title: "Mai",
        description: "Quản lý với quyền nhân sự đầy đủ",
        meta: "LN001_mai"
      },
      {
        id: "receptionist",
        title: "Lan",
        description: "Lễ tân phụ trách lịch, check-in và checkout",
        meta: "LN001_lan"
      }
    ]
  },
  services: {
    title: "Dịch vụ",
    description: "Danh mục dịch vụ và giá theo chi nhánh",
    stats: [
      { label: "Nhóm dịch vụ", value: "4", hint: "Nail, spa, eyelash, waxing" },
      { label: "Giá cần cấu hình", value: "3", hint: "Theo từng chi nhánh" },
      { label: "Dịch vụ nội bộ", value: "2", hint: "Chỉ nhân viên thấy khi đặt tại quầy" }
    ],
    workItems: [
      {
        id: "gel",
        title: "Gel Manicure",
        description: "60 phút, dùng để kiểm thử lịch hẹn",
        meta: "PUBLIC"
      },
      {
        id: "spa",
        title: "Spa Pedicure",
        description: "75 phút, có thể thêm add-on",
        meta: "PUBLIC"
      }
    ]
  },
  bookings: {
    title: "Lịch hẹn",
    description: "Lịch trong ngày, check-in và tạo lịch tại quầy",
    stats: [
      { label: "Chờ check-in", value: "3", hint: "Ưu tiên xử lý tại quầy" },
      { label: "Đang phục vụ", value: "2", hint: "Theo dõi tiến độ dịch vụ" },
      { label: "Danh sách chờ", value: "1", hint: "Khách có thể nhận slot trống" }
    ],
    workItems: [
      {
        id: "appt-1",
        title: "09:30 - Gel Manicure",
        description: "Khách Jenny, thợ Tuan",
        meta: "CONFIRMED"
      },
      {
        id: "appt-2",
        title: "10:30 - Walk-in",
        description: "Chưa gán thợ",
        meta: "Cần xử lý"
      }
    ]
  },
  customers: {
    title: "Khách hàng",
    description: "Tìm khách và xem hồ sơ trong phạm vi salon",
    stats: [
      { label: "Khách hôm nay", value: "6", hint: "Có lịch hoặc walk-in" },
      { label: "Ghi chú nội bộ", value: "2", hint: "Chỉ trong salon này" },
      { label: "Hồ sơ cần cập nhật", value: "1", hint: "Thiếu số điện thoại" }
    ],
    workItems: [
      {
        id: "customer-1",
        title: "Khach Hang Mau",
        description: "Tài khoản customer seed trùng email Owner",
        meta: "FULL"
      },
      {
        id: "customer-2",
        title: "Khách walk-in",
        description: "Tạo nhanh tại quầy khi chưa có email",
        meta: "ANONYMOUS"
      }
    ]
  },
  payments: {
    title: "Thanh toán",
    description: "Checkout thủ công bằng tiền mặt hoặc chuyển khoản",
    stats: [
      { label: "Chờ thu tiền", value: "2", hint: "Lịch đã hoàn thành" },
      { label: "Tiền mặt", value: "$640", hint: "Ghi nhận tại quầy" },
      { label: "Chuyển khoản", value: "$610", hint: "Ghi nhận thủ công" }
    ],
    workItems: [
      {
        id: "pay-1",
        title: "Invoice tạm LN001-INV-0001",
        description: "Classic Pedicure, tip $10",
        meta: "Chờ thanh toán"
      }
    ]
  },
  reports: {
    title: "Báo cáo",
    description: "Doanh thu salon và thu nhập cá nhân",
    stats: [
      { label: "Doanh thu hôm nay", value: "$1,250", hint: "Trước điều chỉnh cuối ngày" },
      { label: "Hoa hồng tạm tính", value: "$320", hint: "Theo chính sách salon" },
      { label: "Tip đã ghi nhận", value: "$85", hint: "100% cho thợ trong MVP" }
    ],
    workItems: [
      {
        id: "report-1",
        title: "Báo cáo doanh thu",
        description: "Xem theo ngày, chi nhánh và phương thức thanh toán",
        meta: "Read-only"
      },
      {
        id: "report-2",
        title: "Thu nhập cá nhân",
        description: "Hoa hồng, tip và lương theo kỳ",
        meta: "Read-only"
      }
    ]
  },
  products: {
    title: "Sản phẩm",
    description: "Catalog, tồn kho và đơn hàng sản phẩm",
    stats: [
      { label: "SKU mẫu", value: "12", hint: "Dùng cho màn catalog sau" },
      { label: "Sắp hết hàng", value: "2", hint: "Cần kiểm tra tồn kho" },
      { label: "Đơn tại quầy", value: "1", hint: "Mua kèm dịch vụ" }
    ],
    workItems: [
      {
        id: "product-1",
        title: "Cuticle Oil",
        description: "Sản phẩm chăm sóc móng bán tại quầy",
        meta: "Low stock"
      }
    ]
  },
  social: {
    title: "Mạng xã hội",
    description: "Bài đăng salon và ảnh khách đã cho phép đăng lại",
    stats: [
      { label: "Ảnh có thể đăng", value: "3", hint: "Khách đã đồng ý repost" },
      { label: "Bài đang nháp", value: "1", hint: "Chờ Owner hoặc Manager duyệt" },
      { label: "Watermark", value: "Bật", hint: "Áp dụng cho ảnh chia sẻ" }
    ],
    workItems: [
      {
        id: "social-1",
        title: "Before/after nails",
        description: "Khách đã cho phép salon đăng lại",
        meta: "Ready"
      }
    ]
  },
  intercom: {
    title: "Bộ đàm",
    description: "Liên lạc nhanh trong salon",
    stats: [
      { label: "Đang online", value: "4", hint: "Có thể gọi bộ đàm" },
      { label: "Không làm phiền", value: "1", hint: "Không nhận cuộc gọi" },
      { label: "Ring timeout", value: "30s", hint: "Cấu hình bởi Owner" }
    ],
    workItems: [
      {
        id: "intercom-1",
        title: "Gọi lễ tân",
        description: "Liên hệ nhanh khi cần khách check-in",
        meta: "AVAILABLE"
      },
      {
        id: "intercom-2",
        title: "Broadcast",
        description: "Phát thông báo đến tất cả nhân viên trong ca",
        meta: "P1"
      }
    ]
  },
  settings: {
    title: "Cài đặt",
    description: "Thông tin salon và cấu hình vận hành",
    stats: [
      { label: "Chi nhánh chính", value: "1", hint: "Dùng làm mặc định khi đăng ký Owner" },
      { label: "Chính sách", value: "4", hint: "Hoa hồng, tip, hủy lịch, thành viên" },
      { label: "Quyền Manager", value: "4", hint: "Các quyền có thể bật tắt" }
    ],
    workItems: [
      {
        id: "setting-1",
        title: "Hồ sơ salon",
        description: "Tên, địa chỉ, số điện thoại và mã salon cố định",
        meta: "Owner"
      },
      {
        id: "setting-2",
        title: "Quyền Manager",
        description: "Chỉ Owner được chỉnh quyền có biểu tượng cấu hình",
        meta: "Owner"
      }
    ]
  }
};

export function AccessDeniedPage({ routeId }: { routeId: BusinessRouteId }) {
  const route = getBusinessRoute(routeId);

  return (
    <section className="business-page" aria-labelledby="business-denied-title">
      <EmptyState
        action={
          <Link className="ui-button ui-button--secondary ui-button--md" href="/business">
            Về trang chủ
          </Link>
        }
        description={`Mục "${route.label}" không khả dụng cho vai trò của bạn.`}
        title="Không có quyền"
      />
    </section>
  );
}

export function BusinessDashboardPage({ context }: { context: BusinessShellContext }) {
  const content = featureContent.dashboard;

  return (
    <section className="business-page" aria-labelledby="business-dashboard-title">
      <div className="business-page__header">
        <div>
          <p className="eyebrow">Business App</p>
          <h1 id="business-dashboard-title">{content.title}</h1>
          <p>{context.salon.name} - {businessRoleLabels[context.account.role]}</p>
        </div>
        <Badge tone="success">Đang hoạt động</Badge>
      </div>

      <div className="business-stats-grid">
        {content.stats.map((stat) => (
          <StatTile hint={stat.hint} key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <div className="business-grid">
        <Card
          description="Các mục cần nhìn ngay khi mở ca"
          title="Việc hôm nay"
        >
          <DataList
            items={content.workItems.map((item) => ({
              id: item.id,
              title: item.title,
              description: item.description,
              meta: item.meta ? <Badge tone="warning">{item.meta}</Badge> : undefined
            }))}
          />
        </Card>

        <Card description="Chỉ hiện các mục vai trò này được phép dùng" title="Lối tắt">
          <DataList
            items={context.menu.slice(1).map((item) => ({
              id: item.id,
              title: item.label,
              description: item.description,
              action: (
                <Link className="ui-button ui-button--secondary ui-button--sm" href={item.href}>
                  Mở
                </Link>
              )
            }))}
          />
        </Card>
      </div>
    </section>
  );
}

export function BusinessFeaturePage({
  context,
  routeId
}: {
  context: BusinessShellContext;
  routeId: Exclude<BusinessRouteId, "dashboard">;
}) {
  const content = featureContent[routeId];
  const route = getBusinessRoute(routeId);

  return (
    <section className="business-page" aria-labelledby={`business-${routeId}-title`}>
      <div className="business-page__header">
        <div>
          <p className="eyebrow">{route.label}</p>
          <h1 id={`business-${routeId}-title`}>{content.title}</h1>
          <p>{content.description}</p>
        </div>
        <Badge tone="info">{businessRoleLabels[context.account.role]}</Badge>
      </div>

      <div className="business-stats-grid">
        {content.stats.map((stat) => (
          <StatTile hint={stat.hint} key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <Card description="Dữ liệu mẫu ngắn cho shell hiện tại" title="Nội dung chính">
        <DataList
          items={content.workItems.map((item) => ({
            id: item.id,
            title: item.title,
            description: item.description,
            meta: item.meta ? <Badge tone="neutral">{item.meta}</Badge> : undefined
          }))}
        />
      </Card>
    </section>
  );
}
