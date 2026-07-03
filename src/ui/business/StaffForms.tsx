"use client";

import { Check, Lock, QrCode, RotateCcw, Save, Unlock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/src/ui/components/Button";
import { Dialog } from "@/src/ui/components/Dialog";
import { Input } from "@/src/ui/components/Input";
import { Select } from "@/src/ui/components/Select";
import {
  configurablePermissionLabels,
  managerTemplateOptions,
  staffRoleOptions
} from "@/src/ui/business/staffLabels";

type ApiResult<T extends object = Record<string, unknown>> = T & {
  ok?: boolean;
  error?: {
    message?: string;
  };
  nextPath?: string;
};

type StaffFormStaff = {
  id: string;
  name: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  managerTemplate: string | null;
  permissions: Record<string, boolean>;
};

type ResetPayload = {
  qrToken: string;
  resetUrl: string;
  qrSvg: string;
  qrExpiresAt: string;
  fallbackCode: string;
};

const configurablePermissionKeys = [
  "staff.create",
  "staff.delete",
  "staff.reset_password",
  "salon.config"
];

async function postJson<T extends object>(
  endpoint: string,
  body: Record<string, unknown>,
  method = "POST"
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

function redirectTo(nextPath: string | undefined, fallback: string) {
  window.location.assign(nextPath ?? fallback);
}

function Countdown({ expiresAt }: { expiresAt: string }) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSeconds(Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = String(remainingSeconds % 60).padStart(2, "0");

  return (
    <p className="staff-qr__timer" aria-live="polite">
      Hết hạn sau {minutes}:{seconds}
    </p>
  );
}

function ResetDialog({
  onClose,
  reset
}: {
  onClose: () => void;
  reset: ResetPayload | null;
}) {
  return (
    <Dialog
      description="Đưa mã này cho nhân viên. Mã chỉ dùng một lần và hết hạn sau 5 phút."
      open={Boolean(reset)}
      title="Reset bằng QR"
      onClose={onClose}
    >
      {reset ? (
        <div className="staff-qr">
          <div
            aria-label="QR đặt lại mật khẩu"
            className="staff-qr__svg"
            dangerouslySetInnerHTML={{ __html: reset.qrSvg }}
            role="img"
          />
          <Countdown expiresAt={reset.qrExpiresAt} />
          <div className="staff-qr__fallback">
            <span>Mã text fallback</span>
            <strong>{reset.fallbackCode}</strong>
          </div>
          <Link className="text-link" href="/business/reset-password/code">
            Nhập mã text fallback
          </Link>
        </div>
      ) : null}
    </Dialog>
  );
}

export function CreateStaffForm({ canCreateManager }: { canCreateManager: boolean }) {
  const [role, setRole] = useState("RECEPTIONIST");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<{
    staff: StaffFormStaff;
    tempPassword: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      const payload = await postJson<{ staff: StaffFormStaff; tempPassword: string }>(
        "/api/business/staff",
        {
          name: String(formData.get("name") ?? ""),
          role: String(formData.get("role") ?? ""),
          phone: String(formData.get("phone") ?? ""),
          email: String(formData.get("email") ?? ""),
          managerTemplate: String(formData.get("managerTemplate") ?? "CUSTOM")
        }
      );
      setCreated({
        staff: payload.staff,
        tempPassword: payload.tempPassword
      });
      event.currentTarget.reset();
      setRole("RECEPTIONIST");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <section className="staff-success" aria-labelledby="staff-created-title">
        <Check aria-hidden="true" size={28} />
        <div>
          <h2 id="staff-created-title">Đã tạo tài khoản nhân viên</h2>
          <p>Tên đăng nhập và mật khẩu tạm chỉ hiển thị tại đây.</p>
          <dl className="staff-secret">
            <div>
              <dt>Tên đăng nhập</dt>
              <dd>{created.staff.username}</dd>
            </div>
            <div>
              <dt>Mật khẩu tạm</dt>
              <dd>{created.tempPassword}</dd>
            </div>
          </dl>
          <div className="staff-actions-row">
            <Link className="ui-button ui-button--primary ui-button--md" href={`/business/staff/${created.staff.id}`}>
              Xem chi tiết
            </Link>
            <Button variant="secondary" onClick={() => setCreated(null)}>
              Tạo nhân viên khác
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <form className="auth-form staff-form" onSubmit={handleSubmit}>
      <Input autoComplete="name" label="Tên nhân viên" name="name" required />
      <Select
        label="Vai trò"
        name="role"
        options={staffRoleOptions.filter((option) => canCreateManager || option.value !== "MANAGER")}
        required
        value={role}
        onChange={(event) => setRole(event.target.value)}
      />
      {role === "MANAGER" ? (
        <Select
          hint="Owner có thể chỉnh từng quyền sau khi tạo."
          label="Template quyền Manager"
          name="managerTemplate"
          options={managerTemplateOptions}
          required
        />
      ) : null}
      <Input autoComplete="tel" inputMode="tel" label="Số điện thoại" name="phone" required />
      <Input autoComplete="email" label="Email liên hệ" name="email" type="email" />

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <Button disabled={submitting} leadingIcon={<Save aria-hidden="true" size={18} />} size="lg" type="submit">
        {submitting ? "Đang tạo..." : "Tạo nhân viên"}
      </Button>
    </form>
  );
}

export function StaffEditForm({ canEdit, staff }: { canEdit: boolean; staff: StaffFormStaff }) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canEdit) {
      return;
    }

    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await postJson(
        `/api/business/staff/${staff.id}`,
        {
          name: String(formData.get("name") ?? ""),
          phone: String(formData.get("phone") ?? ""),
          email: String(formData.get("email") ?? ""),
          role: String(formData.get("role") ?? "")
        },
        "PATCH"
      );
      setMessage("Đã lưu thông tin nhân viên.");
      window.location.reload();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form staff-form" onSubmit={handleSubmit}>
      <Input defaultValue={staff.name} disabled={!canEdit} label="Tên nhân viên" name="name" required />
      <Select
        defaultValue={staff.role}
        disabled={!canEdit}
        label="Vai trò"
        name="role"
        options={staffRoleOptions}
        required
      />
      <Input
        defaultValue={staff.phone ?? ""}
        disabled={!canEdit}
        inputMode="tel"
        label="Số điện thoại"
        name="phone"
        required
      />
      <Input
        defaultValue={staff.email ?? ""}
        disabled={!canEdit}
        label="Email liên hệ"
        name="email"
        type="email"
      />

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p className="form-success">{message}</p> : null}

      {canEdit ? (
        <Button disabled={submitting} leadingIcon={<Save aria-hidden="true" size={18} />} type="submit">
          {submitting ? "Đang lưu..." : "Lưu"}
        </Button>
      ) : null}
    </form>
  );
}

export function StaffActionPanel({
  canLock,
  canReactivate,
  canResetPassword,
  staff
}: {
  canLock: boolean;
  canReactivate: boolean;
  canResetPassword: boolean;
  staff: StaffFormStaff;
}) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState("");
  const [reset, setReset] = useState<ResetPayload | null>(null);

  async function runAction(action: "lock" | "reactivate" | "reset-password") {
    setError("");
    setSubmitting(action);

    try {
      const payload = await postJson<{ reset?: ResetPayload }>(
        `/api/business/staff/${staff.id}/${action}`,
        action === "lock" ? { reason: "Khóa từ màn hình nhân viên" } : {}
      );

      if (payload.reset) {
        setReset(payload.reset);
      } else {
        window.location.reload();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting("");
    }
  }

  return (
    <div className="staff-actions">
      <div className="staff-actions-row">
        {canResetPassword ? (
          <Button
            disabled={Boolean(submitting)}
            leadingIcon={<QrCode aria-hidden="true" size={18} />}
            variant="secondary"
            onClick={() => void runAction("reset-password")}
          >
            {submitting === "reset-password" ? "Đang tạo..." : "Reset bằng QR"}
          </Button>
        ) : null}
        {canLock ? (
          <Button
            disabled={Boolean(submitting)}
            leadingIcon={<Lock aria-hidden="true" size={18} />}
            variant="danger"
            onClick={() => void runAction("lock")}
          >
            {submitting === "lock" ? "Đang khóa..." : "Khóa tài khoản"}
          </Button>
        ) : null}
        {canReactivate ? (
          <Button
            disabled={Boolean(submitting)}
            leadingIcon={<Unlock aria-hidden="true" size={18} />}
            variant="secondary"
            onClick={() => void runAction("reactivate")}
          >
            {submitting === "reactivate" ? "Đang mở..." : "Mở khóa"}
          </Button>
        ) : null}
      </div>
      {staff.status === "LOCKED" ? (
        <p className="staff-action-hint">Nhân viên cần mã QR mở khóa để đổi mật khẩu mới.</p>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <ResetDialog reset={reset} onClose={() => setReset(null)} />
    </div>
  );
}

export function ManagerPermissionsForm({
  canEdit,
  staff
}: {
  canEdit: boolean;
  staff: StaffFormStaff;
}) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canEdit) {
      return;
    }

    setError("");
    setMessage("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const permissions = Object.fromEntries(
      configurablePermissionKeys.map((permission) => [permission, formData.get(permission) === "on"])
    );

    try {
      await postJson(`/api/business/staff/${staff.id}/permissions`, { permissions }, "PUT");
      setMessage("Đã lưu phân quyền Manager.");
      window.location.reload();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (staff.role !== "MANAGER") {
    return null;
  }

  return (
    <form className="staff-permissions" onSubmit={handleSubmit}>
      {configurablePermissionKeys.map((permission) => (
        <label className="staff-toggle" key={permission}>
          <input
            defaultChecked={Boolean(staff.permissions[permission])}
            disabled={!canEdit}
            name={permission}
            type="checkbox"
          />
          <span>{configurablePermissionLabels[permission]}</span>
        </label>
      ))}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p className="form-success">{message}</p> : null}

      {canEdit ? (
        <Button disabled={submitting} leadingIcon={<RotateCcw aria-hidden="true" size={18} />} type="submit">
          {submitting ? "Đang lưu..." : "Lưu phân quyền"}
        </Button>
      ) : (
        <p className="staff-action-hint">Chỉ Owner được sửa quyền Manager.</p>
      )}
    </form>
  );
}

export function ResetPasswordByTokenForm({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const usesFallback = token === "code";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const payload = await postJson("/api/auth/business/reset-password", {
        token: usesFallback ? "" : token,
        fallbackCode: String(formData.get("fallbackCode") ?? ""),
        newPassword: String(formData.get("newPassword") ?? ""),
        confirmPassword: String(formData.get("confirmPassword") ?? "")
      });
      redirectTo(payload.nextPath, "/business");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {usesFallback ? (
        <Input label="Mã text fallback" name="fallbackCode" placeholder="A1B2-C3D4" required />
      ) : null}
      <Input autoComplete="new-password" label="Mật khẩu mới" minLength={6} name="newPassword" required type="password" />
      <Input
        autoComplete="new-password"
        label="Xác nhận mật khẩu"
        minLength={6}
        name="confirmPassword"
        required
        type="password"
      />

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <Button disabled={submitting} size="lg" type="submit">
        {submitting ? "Đang lưu..." : "Lưu mật khẩu"}
      </Button>
    </form>
  );
}
