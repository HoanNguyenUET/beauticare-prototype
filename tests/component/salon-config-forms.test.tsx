import { DayOfWeek } from "@prisma/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LocationSettingsPanel,
  ProfileSettingsForm
} from "../../src/ui/business/SalonConfigForms";
import type { LocationSettings, SalonProfileSettings } from "../../src/server/business/salonConfigService";

const profile: SalonProfileSettings = {
  id: "salon-1",
  code: "LN001",
  name: "Luxury Nails",
  address: "9200 Bolsa Ave, Westminster, CA 92683",
  phone: "7145551234",
  description: "Nail salon gia đình tại Little Saigon.",
  logoUrl: null,
  coverImageUrl: null,
  socialLinks: {
    instagram: "https://instagram.com/luxurynails"
  }
};

const hours = [
  DayOfWeek.MON,
  DayOfWeek.TUE,
  DayOfWeek.WED,
  DayOfWeek.THU,
  DayOfWeek.FRI,
  DayOfWeek.SAT,
  DayOfWeek.SUN
].map((dayOfWeek) => ({
  dayOfWeek,
  isClosed: false,
  ranges: [{ startMinutes: 9 * 60, endMinutes: 18 * 60 }]
}));

const locations: LocationSettings[] = [
  {
    id: "location-1",
    name: "Luxury Nails - Bolsa",
    address: "9200 Bolsa Ave, Westminster, CA 92683",
    phone: "7145551234",
    timezone: "America/Los_Angeles",
    isPrimary: true,
    isActive: true,
    taxRateBps: 875,
    taxName: "Sales Tax",
    businessHours: hours
  }
];

describe("salon config forms", () => {
  it("renders profile form with read-only salon code and public preview", () => {
    const html = renderToStaticMarkup(<ProfileSettingsForm profile={profile} />);

    expect(html).toContain("Mã salon");
    expect(html).toContain("LN001");
    expect(html).toContain("Preview public cơ bản");
    expect(html).toContain("Logo URL");
    expect(html).toContain("Instagram");
  });

  it("renders location CRUD form with business hours", () => {
    const html = renderToStaticMarkup(<LocationSettingsPanel locations={locations} />);

    expect(html).toContain("Thêm chi nhánh");
    expect(html).toContain("Luxury Nails - Bolsa");
    expect(html).toContain("Giờ mở cửa");
    expect(html).toContain("Mở Thứ 2");
    expect(html).toContain("Cho phép dùng chi nhánh này trong vận hành");
  });
});
