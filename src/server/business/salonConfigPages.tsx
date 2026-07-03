import { ArrowLeft, CalendarClock, CreditCard, Crown, MapPin, Store } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccessDeniedPage } from "@/src/ui/business/BusinessFeaturePage";
import {
  BookingSettingsForm,
  LocationSettingsPanel,
  MembershipSettingsForm,
  PaymentSettingsForm,
  ProfileSettingsForm
} from "@/src/ui/business/SalonConfigForms";
import { Badge } from "@/src/ui/components/Badge";
import { Card } from "@/src/ui/components/Card";
import { getBusinessShellContextFromCookies } from "./context";
import { getSalonConfigSettingsForSalon } from "./salonConfigService";

type SettingsPageId = "profile" | "locations" | "booking" | "payments" | "membership";

const settingsNav: Array<{
  id: SettingsPageId;
  href: string;
  title: string;
  description: string;
  icon: typeof Store;
}> = [
  {
    id: "profile",
    href: "/business/settings/profile",
    title: "Hồ sơ salon",
    description: "Tên, mô tả, phone, ảnh/logo, social links và preview public.",
    icon: Store
  },
  {
    id: "locations",
    href: "/business/settings/locations",
    title: "Chi nhánh & giờ mở cửa",
    description: "Multi-location MVP, địa chỉ, timezone, trạng thái và closed days.",
    icon: MapPin
  },
  {
    id: "booking",
    href: "/business/settings/booking",
    title: "Quy định đặt lịch",
    description: "Cancellation window, no-show threshold/fee và slot interval.",
    icon: CalendarClock
  },
  {
    id: "payments",
    href: "/business/settings/payments",
    title: "Thuế, tip & hoa hồng",
    description: "Flat tax theo chi nhánh, tip mặc định và placeholder hoa hồng.",
    icon: CreditCard
  },
  {
    id: "membership",
    href: "/business/settings/membership",
    title: "Hạng thành viên",
    description: "Silver, Gold, Platinum mặc định và điều kiện lên hạng per-salon.",
    icon: Crown
  }
];

async function requireSettingsAccess() {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    redirect("/business/login");
  }

  if (!context.permissions.includes("salon.config")) {
    return {
      context,
      denied: <AccessDeniedPage routeId="settings" />
    };
  }

  return {
    context,
    denied: null
  };
}

function SettingsHeader({
  description,
  title
}: {
  description: string;
  title: string;
}) {
  return (
    <div className="business-page__header">
      <div>
        <p className="eyebrow">Cài đặt salon</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <Link className="ui-button ui-button--secondary ui-button--md" href="/business/settings">
        <ArrowLeft aria-hidden="true" size={18} />
        <span>Về cài đặt</span>
      </Link>
    </div>
  );
}

export async function renderSalonSettingsIndexPage() {
  const access = await requireSettingsAccess();

  if (access.denied) {
    return access.denied;
  }

  return (
    <section className="business-page" aria-labelledby="business-settings-title">
      <div className="business-page__header">
        <div>
          <p className="eyebrow">Cài đặt</p>
          <h1 id="business-settings-title">Cấu hình salon</h1>
          <p>Thông tin salon, chi nhánh, thuế, đặt lịch, tip và membership.</p>
        </div>
        <Badge tone="info">salon.config</Badge>
      </div>

      <div className="settings-nav-grid">
        {settingsNav.map((item) => {
          const Icon = item.icon;

          return (
            <Link className="settings-nav-card" href={item.href} key={item.id}>
              <Icon aria-hidden="true" size={24} />
              <span>{item.title}</span>
              <p>{item.description}</p>
            </Link>
          );
        })}
      </div>

      <Card
        description="Mọi thay đổi quan trọng ở các trang này có audit log với người sửa và thời điểm."
        title="Guard & audit"
      >
        <p className="settings-note">
          Owner luôn có quyền. Manager chỉ thấy trang này khi được cấp quyền salon.config.
          Receptionist, Technician và Accountant không được sửa cấu hình vận hành.
        </p>
      </Card>
    </section>
  );
}

export async function renderSalonProfileSettingsPage() {
  const access = await requireSettingsAccess();

  if (access.denied) {
    return access.denied;
  }

  const settings = await getSalonConfigSettingsForSalon(access.context.salon.id);

  return (
    <section className="business-page" aria-labelledby="business-settings-profile-title">
      <SettingsHeader
        description="Mã salon chỉ hiển thị read-only. Các URL hình ảnh dùng preview MVP, chưa upload storage."
        title="Hồ sơ salon"
      />
      <ProfileSettingsForm profile={settings.salon} />
    </section>
  );
}

export async function renderSalonLocationSettingsPage() {
  const access = await requireSettingsAccess();

  if (access.denied) {
    return access.denied;
  }

  const settings = await getSalonConfigSettingsForSalon(access.context.salon.id);

  return (
    <section className="business-page" aria-labelledby="business-settings-locations-title">
      <SettingsHeader
        description="Mỗi chi nhánh có địa chỉ, phone, timezone, trạng thái, giờ mở cửa và ngày nghỉ riêng."
        title="Chi nhánh & giờ mở cửa"
      />
      <LocationSettingsPanel locations={settings.locations} />
    </section>
  );
}

export async function renderSalonBookingSettingsPage() {
  const access = await requireSettingsAccess();

  if (access.denied) {
    return access.denied;
  }

  const settings = await getSalonConfigSettingsForSalon(access.context.salon.id);

  return (
    <section className="business-page business-page--narrow" aria-labelledby="business-settings-booking-title">
      <SettingsHeader
        description="Các rule này làm input cho booking Prompt 12; Prompt 8 chỉ lưu cấu hình và audit."
        title="Quy định đặt lịch"
      />
      <BookingSettingsForm policy={settings.bookingPolicy} />
    </section>
  );
}

export async function renderSalonPaymentSettingsPage() {
  const access = await requireSettingsAccess();

  if (access.denied) {
    return access.denied;
  }

  const settings = await getSalonConfigSettingsForSalon(access.context.salon.id);

  return (
    <section className="business-page" aria-labelledby="business-settings-payments-title">
      <SettingsHeader
        description="Tax là flat rate theo chi nhánh. Tip lưu policy mặc định. Commission chỉ là placeholder."
        title="Thuế, tip & hoa hồng"
      />
      <PaymentSettingsForm
        commission={settings.commissionDefaultPolicy}
        taxLocations={settings.taxLocations}
        tipPolicy={settings.tipPolicy}
      />
    </section>
  );
}

export async function renderSalonMembershipSettingsPage() {
  const access = await requireSettingsAccess();

  if (access.denied) {
    return access.denied;
  }

  const settings = await getSalonConfigSettingsForSalon(access.context.salon.id);

  return (
    <section className="business-page" aria-labelledby="business-settings-membership-title">
      <SettingsHeader
        description="Membership là per-salon, default Silver/Gold/Platinum. MVP chỉ xử lý lên hạng."
        title="Hạng thành viên"
      />
      <MembershipSettingsForm tiers={settings.membershipTiers} />
    </section>
  );
}
