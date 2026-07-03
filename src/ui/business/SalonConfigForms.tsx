"use client";

import {
  BadgePercent,
  Building2,
  CalendarClock,
  Crown,
  MapPin,
  Plus,
  Save
} from "lucide-react";
import { useState, type FormEvent } from "react";
import type {
  BookingPolicySettings,
  CommissionDefaultSettings,
  LocationSettings,
  MembershipTierSettings,
  SalonProfileSettings,
  TaxLocationSettings,
  TipPolicySettings
} from "@/src/server/business/salonConfigService";
import { Badge } from "@/src/ui/components/Badge";
import { Button } from "@/src/ui/components/Button";
import { Input } from "@/src/ui/components/Input";
import { Select } from "@/src/ui/components/Select";

type ApiResult<T extends object = Record<string, unknown>> = T & {
  ok?: boolean;
  error?: {
    message?: string;
  };
};

type UiDay = {
  value: "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";
  label: string;
};

const days: UiDay[] = [
  { value: "MON", label: "Thứ 2" },
  { value: "TUE", label: "Thứ 3" },
  { value: "WED", label: "Thứ 4" },
  { value: "THU", label: "Thứ 5" },
  { value: "FRI", label: "Thứ 6" },
  { value: "SAT", label: "Thứ 7" },
  { value: "SUN", label: "Chủ nhật" }
];

const defaultHours = days.map((day) => ({
  dayOfWeek: day.value,
  isClosed: false,
  ranges: [{ startMinutes: 9 * 60, endMinutes: 18 * 60 }]
}));

async function sendJson<T extends object>(
  endpoint: string,
  body: Record<string, unknown>,
  method = "PATCH"
) {
  const response = await fetch(endpoint, {
    method,
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
  const payload = (await response.json().catch(() => ({}))) as ApiResult<T>;

  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error?.message ?? "Có lỗi xảy ra. Vui lòng thử lại.");
  }

  return payload;
}

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function timeToMinutes(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (!match) {
    return Number.NaN;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function centsToDollars(cents: number) {
  return (cents / 100).toFixed(2);
}

function dollarsToCents(value: string) {
  const normalized = value.replace(/[$,]/g, "").trim();
  const amount = Number(normalized);

  if (!Number.isFinite(amount)) {
    return Number.NaN;
  }

  return Math.round(amount * 100);
}

function bpsToPercent(rateBps: number) {
  return (rateBps / 100).toFixed(2);
}

function percentToBps(value: string) {
  const amount = Number(value.trim());

  if (!Number.isFinite(amount)) {
    return Number.NaN;
  }

  return Math.round(amount * 100);
}

function StatusMessage({ error, message }: { error: string; message: string }) {
  if (error) {
    return (
      <p className="form-error" role="alert">
        {error}
      </p>
    );
  }

  if (message) {
    return (
      <p className="form-success" role="status">
        {message}
      </p>
    );
  }

  return null;
}

function buildHoursFromForm(formData: FormData, prefix: string) {
  return days.map((day) => {
    const closed = formData.get(`${prefix}_${day.value}_closed`) === "on";

    if (closed) {
      return {
        dayOfWeek: day.value,
        isClosed: true,
        ranges: []
      };
    }

    return {
      dayOfWeek: day.value,
      isClosed: false,
      ranges: [
        {
          startMinutes: timeToMinutes(field(formData, `${prefix}_${day.value}_start`)),
          endMinutes: timeToMinutes(field(formData, `${prefix}_${day.value}_end`))
        }
      ]
    };
  });
}

function HoursFields({
  hours,
  prefix
}: {
  hours: LocationSettings["businessHours"];
  prefix: string;
}) {
  return (
    <fieldset className="settings-hours">
      <legend>Giờ mở cửa</legend>
      <div className="settings-hours__grid">
        {days.map((day) => {
          const configured =
            hours.find((businessDay) => businessDay.dayOfWeek === day.value) ??
            defaultHours.find((businessDay) => businessDay.dayOfWeek === day.value)!;
          const firstRange = configured.ranges[0] ?? {
            startMinutes: 9 * 60,
            endMinutes: 18 * 60
          };

          return (
            <div className="settings-hours__row" key={`${prefix}-${day.value}`}>
              <label className="settings-checkbox">
                <input
                  defaultChecked={configured.isClosed}
                  name={`${prefix}_${day.value}_closed`}
                  type="checkbox"
                />
                <span>{day.label} nghỉ</span>
              </label>
              <Input
                defaultValue={minutesToTime(firstRange.startMinutes)}
                label={`Mở ${day.label}`}
                name={`${prefix}_${day.value}_start`}
                type="time"
              />
              <Input
                defaultValue={minutesToTime(firstRange.endMinutes)}
                label={`Đóng ${day.label}`}
                name={`${prefix}_${day.value}_end`}
                type="time"
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ProfileSettingsForm({ profile }: { profile: SalonProfileSettings }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previewName, setPreviewName] = useState(profile.name);
  const [previewDescription, setPreviewDescription] = useState(profile.description ?? "");
  const [previewLogo, setPreviewLogo] = useState(profile.logoUrl ?? "");
  const [previewCover, setPreviewCover] = useState(profile.coverImageUrl ?? "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await sendJson("/api/business/salon", {
        name: field(formData, "name"),
        address: field(formData, "address"),
        phone: field(formData, "phone"),
        description: field(formData, "description"),
        logoUrl: field(formData, "logoUrl"),
        coverImageUrl: field(formData, "coverImageUrl"),
        socialLinks: {
          instagram: field(formData, "instagram"),
          facebook: field(formData, "facebook"),
          tiktok: field(formData, "tiktok"),
          zalo: field(formData, "zalo")
        }
      });
      setMessage("Đã lưu hồ sơ salon.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="settings-two-column">
      <form className="auth-form settings-form" onSubmit={handleSubmit}>
        <Input label="Mã salon" name="code" readOnly value={profile.code} />
        <Input
          defaultValue={profile.name}
          label="Tên salon"
          name="name"
          onChange={(event) => setPreviewName(event.target.value)}
          required
        />
        <Input defaultValue={profile.address} label="Địa chỉ chính" name="address" required />
        <Input
          autoComplete="tel"
          defaultValue={profile.phone ?? ""}
          inputMode="tel"
          label="Số điện thoại"
          name="phone"
        />
        <label className="ui-field">
          <span className="ui-label">Mô tả public</span>
          <textarea
            className="settings-textarea"
            defaultValue={profile.description ?? ""}
            maxLength={500}
            name="description"
            onChange={(event) => setPreviewDescription(event.target.value)}
            rows={4}
          />
        </label>
        <Input
          defaultValue={profile.logoUrl ?? ""}
          hint="Dùng URL https:// cho MVP, chưa upload file storage."
          label="Logo URL"
          name="logoUrl"
          onChange={(event) => setPreviewLogo(event.target.value)}
          type="url"
        />
        <Input
          defaultValue={profile.coverImageUrl ?? ""}
          hint="Ảnh cover hiển thị trong preview public cơ bản."
          label="Cover URL"
          name="coverImageUrl"
          onChange={(event) => setPreviewCover(event.target.value)}
          type="url"
        />
        <div className="settings-grid-2">
          <Input defaultValue={profile.socialLinks.instagram ?? ""} label="Instagram" name="instagram" type="url" />
          <Input defaultValue={profile.socialLinks.facebook ?? ""} label="Facebook" name="facebook" type="url" />
          <Input defaultValue={profile.socialLinks.tiktok ?? ""} label="TikTok" name="tiktok" type="url" />
          <Input defaultValue={profile.socialLinks.zalo ?? ""} label="Zalo" name="zalo" type="url" />
        </div>

        <StatusMessage error={error} message={message} />

        <Button disabled={submitting} leadingIcon={<Save aria-hidden="true" size={18} />} size="lg" type="submit">
          {submitting ? "Đang lưu..." : "Lưu hồ sơ"}
        </Button>
      </form>

      <aside className="settings-preview" aria-label="Preview public cơ bản">
        {previewCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" className="settings-preview__cover" src={previewCover} />
        ) : (
          <div className="settings-preview__cover settings-preview__cover--empty" />
        )}
        <div className="settings-preview__body">
          {previewLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="settings-preview__logo" src={previewLogo} />
          ) : (
            <div className="settings-preview__logo settings-preview__logo--empty">
              <Building2 aria-hidden="true" size={28} />
            </div>
          )}
          <Badge tone="info">Mã {profile.code}</Badge>
          <h2>{previewName || profile.name}</h2>
          <p>{previewDescription || "Mô tả salon sẽ hiển thị ở đây khi mở public profile."}</p>
        </div>
      </aside>
    </div>
  );
}

function LocationForm({
  location
}: {
  location: LocationSettings;
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const prefix = `location_${location.id}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await sendJson(`/api/business/locations/${location.id}`, {
        name: field(formData, "name"),
        address: field(formData, "address"),
        phone: field(formData, "phone"),
        timezone: field(formData, "timezone"),
        isActive: formData.get("isActive") === "on",
        businessHours: buildHoursFromForm(formData, prefix)
      });
      setMessage("Đã lưu chi nhánh và giờ mở cửa.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="settings-location" onSubmit={handleSubmit}>
      <div className="settings-location__header">
        <div>
          <h2>{location.name}</h2>
          <p>{location.address}</p>
        </div>
        <div className="settings-badges">
          {location.isPrimary ? <Badge tone="info">Chính</Badge> : null}
          <Badge tone={location.isActive ? "success" : "neutral"}>
            {location.isActive ? "Đang hoạt động" : "Đã tắt"}
          </Badge>
        </div>
      </div>
      <div className="settings-grid-2">
        <Input defaultValue={location.name} label="Tên chi nhánh" name="name" required />
        <Input defaultValue={location.timezone} label="Timezone" name="timezone" required />
        <Input defaultValue={location.address} label="Địa chỉ" name="address" required />
        <Input defaultValue={location.phone ?? ""} inputMode="tel" label="Số điện thoại" name="phone" />
      </div>
      <label className="settings-checkbox">
        <input defaultChecked={location.isActive} name="isActive" type="checkbox" />
        <span>Cho phép dùng chi nhánh này trong vận hành</span>
      </label>
      <HoursFields hours={location.businessHours} prefix={prefix} />
      <StatusMessage error={error} message={message} />
      <Button disabled={submitting} leadingIcon={<Save aria-hidden="true" size={18} />} type="submit">
        {submitting ? "Đang lưu..." : "Lưu chi nhánh"}
      </Button>
    </form>
  );
}

export function LocationSettingsPanel({ locations }: { locations: LocationSettings[] }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const createPrefix = "new_location";

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      await sendJson(
        "/api/business/locations",
        {
          name: field(formData, "name"),
          address: field(formData, "address"),
          phone: field(formData, "phone"),
          timezone: field(formData, "timezone"),
          isActive: true,
          businessHours: buildHoursFromForm(formData, createPrefix)
        },
        "POST"
      );
      setMessage("Đã thêm chi nhánh.");
      form.reset();
      window.location.assign("/business/settings/locations");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="settings-stack">
      <form className="settings-location settings-location--new" onSubmit={handleCreate}>
        <div className="settings-location__header">
          <div>
            <h2>Thêm chi nhánh</h2>
            <p>Multi-location MVP dùng chung dữ liệu salon, mỗi chi nhánh có giờ và thuế riêng.</p>
          </div>
          <MapPin aria-hidden="true" size={24} />
        </div>
        <div className="settings-grid-2">
          <Input label="Tên chi nhánh" name="name" required />
          <Input defaultValue="America/Los_Angeles" label="Timezone" name="timezone" required />
          <Input label="Địa chỉ" name="address" required />
          <Input inputMode="tel" label="Số điện thoại" name="phone" />
        </div>
        <HoursFields hours={defaultHours as LocationSettings["businessHours"]} prefix={createPrefix} />
        <StatusMessage error={error} message={message} />
        <Button disabled={submitting} leadingIcon={<Plus aria-hidden="true" size={18} />} type="submit">
          {submitting ? "Đang thêm..." : "Thêm chi nhánh"}
        </Button>
      </form>

      {locations.map((location) => (
        <LocationForm key={location.id} location={location} />
      ))}
    </div>
  );
}

export function BookingSettingsForm({ policy }: { policy: BookingPolicySettings }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await sendJson("/api/business/settings/booking", {
        bufferMinutes: Number(field(formData, "bufferMinutes")),
        maxAdvanceDays: Number(field(formData, "maxAdvanceDays")),
        cancellationWindowMinutes: Number(field(formData, "cancellationWindowMinutes")),
        noShowThresholdCount: Number(field(formData, "noShowThresholdCount")),
        noShowFeeCents: dollarsToCents(field(formData, "noShowFeeUsd")),
        slotIntervalMinutes: Number(field(formData, "slotIntervalMinutes"))
      });
      setMessage("Đã lưu quy định đặt lịch.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form settings-form settings-form--narrow" onSubmit={handleSubmit}>
      <div className="settings-callout">
        <CalendarClock aria-hidden="true" size={22} />
        <p>Quy định hủy và no-show đang là cấu hình vận hành. Prompt 8 chưa tự thu phí hoặc chặn đặt lịch.</p>
      </div>
      <Input
        defaultValue={policy.slotIntervalMinutes}
        hint="Khoảng cách hiển thị slot, ví dụ 15 phút."
        inputMode="numeric"
        label="Khoảng cách slot (phút)"
        min={5}
        name="slotIntervalMinutes"
        required
        type="number"
      />
      <Input
        defaultValue={policy.bufferMinutes}
        inputMode="numeric"
        label="Buffer giữa lịch hẹn (phút)"
        min={1}
        name="bufferMinutes"
        required
        type="number"
      />
      <Input
        defaultValue={policy.maxAdvanceDays}
        inputMode="numeric"
        label="Cho đặt trước tối đa (ngày)"
        min={1}
        name="maxAdvanceDays"
        required
        type="number"
      />
      <Input
        defaultValue={policy.cancellationWindowMinutes}
        hint="Ví dụ 1440 phút là 24 giờ trước lịch hẹn."
        inputMode="numeric"
        label="Cửa sổ hủy lịch không phạt (phút)"
        min={0}
        name="cancellationWindowMinutes"
        required
        type="number"
      />
      <div className="settings-grid-2">
        <Input
          defaultValue={policy.noShowThresholdCount}
          inputMode="numeric"
          label="Số lần no-show để gắn cờ"
          min={0}
          name="noShowThresholdCount"
          required
          type="number"
        />
        <Input
          defaultValue={centsToDollars(policy.noShowFeeCents)}
          inputMode="decimal"
          label="Phí no-show mặc định (USD)"
          min={0}
          name="noShowFeeUsd"
          required
          step="0.01"
          type="number"
        />
      </div>

      <StatusMessage error={error} message={message} />

      <Button disabled={submitting} leadingIcon={<Save aria-hidden="true" size={18} />} size="lg" type="submit">
        {submitting ? "Đang lưu..." : "Lưu quy định đặt lịch"}
      </Button>
    </form>
  );
}

export function PaymentSettingsForm({
  commission,
  taxLocations,
  tipPolicy
}: {
  commission: CommissionDefaultSettings;
  taxLocations: TaxLocationSettings[];
  tipPolicy: TipPolicySettings;
}) {
  const [taxMessage, setTaxMessage] = useState("");
  const [taxError, setTaxError] = useState("");
  const [tipMessage, setTipMessage] = useState("");
  const [tipError, setTipError] = useState("");
  const [taxSubmitting, setTaxSubmitting] = useState(false);
  const [tipSubmitting, setTipSubmitting] = useState(false);

  async function handleTaxSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTaxError("");
    setTaxMessage("");
    setTaxSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await sendJson("/api/business/settings/tax", {
        configs: taxLocations.map((location) => ({
          locationId: location.locationId,
          taxName: field(formData, `taxName_${location.locationId}`),
          taxRateBps: percentToBps(field(formData, `taxRate_${location.locationId}`))
        }))
      });
      setTaxMessage("Đã lưu thuế.");
    } catch (submitError) {
      setTaxError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setTaxSubmitting(false);
    }
  }

  async function handleTipSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTipError("");
    setTipMessage("");
    setTipSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await sendJson("/api/business/settings/tip", {
        type: field(formData, "type"),
        techPercentage: Number(field(formData, "techPercentage")),
        customDescription: field(formData, "customDescription")
      });
      setTipMessage("Đã lưu chính sách tip.");
    } catch (submitError) {
      setTipError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setTipSubmitting(false);
    }
  }

  return (
    <div className="settings-stack">
      <form className="settings-location" onSubmit={handleTaxSubmit}>
        <div className="settings-location__header">
          <div>
            <h2>Thuế theo chi nhánh</h2>
            <p>Giá dịch vụ và snapshot booking lưu pre-tax. Thuế được cộng ở checkout.</p>
          </div>
          <BadgePercent aria-hidden="true" size={24} />
        </div>
        <div className="settings-stack settings-stack--compact">
          {taxLocations.map((location) => (
            <div className="settings-tax-row" key={location.locationId}>
              <Input
                defaultValue={location.taxName}
                label={`Tên thuế - ${location.locationName}`}
                name={`taxName_${location.locationId}`}
                required
              />
              <Input
                defaultValue={bpsToPercent(location.taxRateBps)}
                inputMode="decimal"
                label={`Thuế suất ${location.locationName} (%)`}
                min={0}
                name={`taxRate_${location.locationId}`}
                required
                step="0.01"
                type="number"
              />
            </div>
          ))}
        </div>
        <StatusMessage error={taxError} message={taxMessage} />
        <Button disabled={taxSubmitting} leadingIcon={<Save aria-hidden="true" size={18} />} type="submit">
          {taxSubmitting ? "Đang lưu..." : "Lưu thuế"}
        </Button>
      </form>

      <form className="settings-location" onSubmit={handleTipSubmit}>
        <div className="settings-location__header">
          <div>
            <h2>Tip mặc định</h2>
            <p>MVP mặc định 100% tip cho thợ; có thể lưu mô tả custom để dùng ở checkout sau.</p>
          </div>
          <Badge tone="success">MVP</Badge>
        </div>
        <Select
          defaultValue={tipPolicy.type}
          label="Cách chia tip"
          name="type"
          options={[
            { value: "TECH_100", label: "100% cho thợ" },
            { value: "SPLIT", label: "Chia theo tỷ lệ" },
            { value: "CUSTOM", label: "Chính sách custom" }
          ]}
          required
        />
        <Input
          defaultValue={tipPolicy.techPercentage ?? 100}
          hint="Chỉ dùng khi chọn chia theo tỷ lệ."
          inputMode="numeric"
          label="Tỷ lệ cho thợ (%)"
          max={100}
          min={0}
          name="techPercentage"
          type="number"
        />
        <label className="ui-field">
          <span className="ui-label">Mô tả custom</span>
          <textarea
            className="settings-textarea"
            defaultValue={tipPolicy.customDescription ?? ""}
            maxLength={500}
            name="customDescription"
            rows={3}
          />
        </label>
        <StatusMessage error={tipError} message={tipMessage} />
        <Button disabled={tipSubmitting} leadingIcon={<Save aria-hidden="true" size={18} />} type="submit">
          {tipSubmitting ? "Đang lưu..." : "Lưu tip"}
        </Button>
      </form>

      <section className="settings-location">
        <div className="settings-location__header">
          <div>
            <h2>Hoa hồng mặc định</h2>
            <p>Placeholder cho Prompt 17. Chưa dùng để tính payout trong Prompt 8.</p>
          </div>
          <Badge tone="neutral">Read-only</Badge>
        </div>
        <div className="settings-grid-2">
          <Input label="Hoa hồng mặc định" name="commissionRate" readOnly value={commission.displayRate} />
          <Input label="Ngày hiệu lực" name="commissionEffectiveDate" readOnly value={commission.effectiveDate ?? ""} />
        </div>
        {commission.note ? <p className="settings-note">{commission.note}</p> : null}
      </section>
    </div>
  );
}

function TierForm({ tier }: { tier: MembershipTierSettings }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await sendJson("/api/business/settings/membership-tiers", {
        tierId: tier.id,
        name: field(formData, "name"),
        benefits: field(formData, "benefits"),
        conditionType: field(formData, "conditionType"),
        spendThresholdCents: dollarsToCents(field(formData, "spendThresholdUsd")),
        visitThreshold: Number(field(formData, "visitThreshold") || 0),
        isActive: formData.get("isActive") === "on"
      });
      setMessage("Đã lưu hạng thành viên.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="settings-location" onSubmit={handleSubmit}>
      <div className="settings-location__header">
        <div>
          <h2>{tier.name}</h2>
          <p>{tier.displaySpendThreshold} hoặc {tier.visitThreshold ?? 0} lần ghé tùy điều kiện đã chọn.</p>
        </div>
        <Badge tone={tier.isActive ? "success" : "neutral"}>{tier.isActive ? "Đang bật" : "Đã tắt"}</Badge>
      </div>
      <div className="settings-grid-2">
        <Input defaultValue={tier.name} label="Tên hạng" name="name" required />
        <Select
          defaultValue={tier.conditionType}
          label="Điều kiện lên hạng"
          name="conditionType"
          options={[
            { value: "TOTAL_SPEND_CENTS", label: "Tổng chi tiêu" },
            { value: "TOTAL_VISITS", label: "Số lần ghé" }
          ]}
          required
        />
        <Input
          defaultValue={centsToDollars(tier.spendThresholdCents)}
          inputMode="decimal"
          label="Tổng chi tiêu tối thiểu (USD)"
          min={0}
          name="spendThresholdUsd"
          step="0.01"
          type="number"
        />
        <Input
          defaultValue={tier.visitThreshold ?? 0}
          inputMode="numeric"
          label="Số lần ghé tối thiểu"
          min={0}
          name="visitThreshold"
          type="number"
        />
      </div>
      <label className="ui-field">
        <span className="ui-label">Quyền lợi</span>
        <textarea
          className="settings-textarea"
          defaultValue={tier.benefits}
          maxLength={500}
          name="benefits"
          required
          rows={3}
        />
      </label>
      <label className="settings-checkbox">
        <input defaultChecked={tier.isActive} name="isActive" type="checkbox" />
        <span>Bật hạng này</span>
      </label>
      <StatusMessage error={error} message={message} />
      <Button disabled={submitting} leadingIcon={<Save aria-hidden="true" size={18} />} type="submit">
        {submitting ? "Đang lưu..." : "Lưu hạng"}
      </Button>
    </form>
  );
}

export function MembershipSettingsForm({ tiers }: { tiers: MembershipTierSettings[] }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      await sendJson(
        "/api/business/settings/membership-tiers",
        {
          name: field(formData, "name"),
          benefits: field(formData, "benefits"),
          conditionType: field(formData, "conditionType"),
          spendThresholdCents: dollarsToCents(field(formData, "spendThresholdUsd")),
          visitThreshold: Number(field(formData, "visitThreshold") || 0),
          isActive: true
        },
        "POST"
      );
      setMessage("Đã thêm hạng thành viên.");
      form.reset();
      window.location.assign("/business/settings/membership");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="settings-stack">
      <form className="settings-location settings-location--new" onSubmit={handleCreate}>
        <div className="settings-location__header">
          <div>
            <h2>Thêm hạng thành viên</h2>
            <p>Membership là per-salon. MVP chỉ dùng điều kiện lên hạng, chưa tự hạ hạng.</p>
          </div>
          <Crown aria-hidden="true" size={24} />
        </div>
        <div className="settings-grid-2">
          <Input label="Tên hạng" name="name" required />
          <Select
            defaultValue="TOTAL_SPEND_CENTS"
            label="Điều kiện lên hạng"
            name="conditionType"
            options={[
              { value: "TOTAL_SPEND_CENTS", label: "Tổng chi tiêu" },
              { value: "TOTAL_VISITS", label: "Số lần ghé" }
            ]}
            required
          />
          <Input
            defaultValue="0.00"
            inputMode="decimal"
            label="Tổng chi tiêu tối thiểu (USD)"
            min={0}
            name="spendThresholdUsd"
            step="0.01"
            type="number"
          />
          <Input
            defaultValue={0}
            inputMode="numeric"
            label="Số lần ghé tối thiểu"
            min={0}
            name="visitThreshold"
            type="number"
          />
        </div>
        <label className="ui-field">
          <span className="ui-label">Quyền lợi</span>
          <textarea className="settings-textarea" maxLength={500} name="benefits" required rows={3} />
        </label>
        <StatusMessage error={error} message={message} />
        <Button disabled={submitting} leadingIcon={<Plus aria-hidden="true" size={18} />} type="submit">
          {submitting ? "Đang thêm..." : "Thêm hạng"}
        </Button>
      </form>

      {tiers.map((tier) => (
        <TierForm key={tier.id} tier={tier} />
      ))}
    </div>
  );
}
