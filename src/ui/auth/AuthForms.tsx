"use client";

import { useState, type FormEvent } from "react";

type ApiResult = {
  ok?: boolean;
  nextPath?: string;
  requirePasswordChange?: boolean;
  error?: {
    message?: string;
  };
};

type BusinessLoginMode = "OWNER" | "STAFF";

async function postJson(endpoint: string, body: Record<string, string>) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
  const payload = (await response.json().catch(() => ({}))) as ApiResult;

  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error?.message ?? "Có lỗi xảy ra. Vui lòng thử lại.");
  }

  return payload;
}

function redirectTo(nextPath: string | undefined, fallback: string) {
  window.location.assign(nextPath ?? fallback);
}

export function BusinessLoginForm() {
  const [mode, setMode] = useState<BusinessLoginMode>("OWNER");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    let body: Record<string, string>;

    if (mode === "OWNER") {
      body = {
        accountType: "OWNER",
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? "")
      };
    } else {
      body = {
        accountType: "STAFF",
        username: String(formData.get("username") ?? ""),
        password: String(formData.get("password") ?? "")
      };
    }

    try {
      const payload = await postJson("/api/auth/business/login", body);
      redirectTo(payload.nextPath, "/business");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <div className="segmented-control" aria-label="Chọn loại tài khoản">
        <button
          aria-pressed={mode === "OWNER"}
          className="segment-button"
          type="button"
          onClick={() => setMode("OWNER")}
        >
          Chủ salon
        </button>
        <button
          aria-pressed={mode === "STAFF"}
          className="segment-button"
          type="button"
          onClick={() => setMode("STAFF")}
        >
          Nhân viên
        </button>
      </div>

      {mode === "OWNER" ? (
        <label className="field">
          <span>Email chủ salon *</span>
          <input autoComplete="email" name="email" required type="email" />
        </label>
      ) : (
        <label className="field">
          <span>Tên đăng nhập *</span>
          <input autoComplete="username" name="username" placeholder="LN001_tuan" required />
        </label>
      )}

      <label className="field">
        <span>Mật khẩu *</span>
        <input autoComplete="current-password" name="password" required type="password" />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button className="primary-button" disabled={submitting} type="submit">
        {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
    </form>
  );
}

export function OwnerRegisterForm() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const payload = await postJson("/api/auth/business/register-owner", {
        salonName: String(formData.get("salonName") ?? ""),
        ownerName: String(formData.get("ownerName") ?? ""),
        ownerEmail: String(formData.get("ownerEmail") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        address: String(formData.get("address") ?? ""),
        password: String(formData.get("password") ?? "")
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
      <label className="field">
        <span>Tên salon *</span>
        <input name="salonName" placeholder="Luxury Nails" required />
      </label>
      <label className="field">
        <span>Tên chủ salon *</span>
        <input autoComplete="name" name="ownerName" required />
      </label>
      <label className="field">
        <span>Email *</span>
        <input autoComplete="email" name="ownerEmail" required type="email" />
      </label>
      <label className="field">
        <span>Số điện thoại *</span>
        <input autoComplete="tel" inputMode="tel" name="phone" placeholder="7145551234" required />
      </label>
      <label className="field">
        <span>Địa chỉ *</span>
        <input autoComplete="street-address" name="address" required />
      </label>
      <label className="field">
        <span>Mật khẩu *</span>
        <input autoComplete="new-password" minLength={8} name="password" required type="password" />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button className="primary-button" disabled={submitting} type="submit">
        {submitting ? "Đang đăng ký..." : "Đăng ký"}
      </button>
    </form>
  );
}

export function BusinessChangePasswordForm() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const payload = await postJson("/api/auth/business/change-password", {
        currentPassword: String(formData.get("currentPassword") ?? ""),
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
      <label className="field">
        <span>Mật khẩu hiện tại *</span>
        <input autoComplete="current-password" name="currentPassword" required type="password" />
      </label>
      <label className="field">
        <span>Mật khẩu mới *</span>
        <input autoComplete="new-password" minLength={6} name="newPassword" required type="password" />
      </label>
      <label className="field">
        <span>Xác nhận mật khẩu *</span>
        <input autoComplete="new-password" minLength={6} name="confirmPassword" required type="password" />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button className="primary-button" disabled={submitting} type="submit">
        {submitting ? "Đang lưu..." : "Lưu mật khẩu"}
      </button>
    </form>
  );
}

export function ClientLoginForm() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const payload = await postJson("/api/auth/client/login", {
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? "")
      });
      redirectTo(payload.nextPath, "/client/account");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Email *</span>
        <input autoComplete="email" name="email" required type="email" />
      </label>
      <label className="field">
        <span>Mật khẩu *</span>
        <input autoComplete="current-password" name="password" required type="password" />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button className="primary-button" disabled={submitting} type="submit">
        {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
    </form>
  );
}

export function ClientRegisterForm() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const payload = await postJson("/api/auth/client/register", {
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        password: String(formData.get("password") ?? "")
      });
      redirectTo(payload.nextPath, "/client/account");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Tên</span>
        <input autoComplete="name" name="name" />
      </label>
      <label className="field">
        <span>Email *</span>
        <input autoComplete="email" name="email" required type="email" />
      </label>
      <label className="field">
        <span>Số điện thoại</span>
        <input autoComplete="tel" inputMode="tel" name="phone" />
      </label>
      <label className="field">
        <span>Mật khẩu *</span>
        <input autoComplete="new-password" minLength={8} name="password" required type="password" />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button className="primary-button" disabled={submitting} type="submit">
        {submitting ? "Đang đăng ký..." : "Đăng ký"}
      </button>
    </form>
  );
}

export function LogoutButton({ fallbackPath = "/business/login" }: { fallbackPath?: string }) {
  const [submitting, setSubmitting] = useState(false);

  async function handleLogout() {
    setSubmitting(true);

    try {
      const payload = await postJson("/api/auth/logout", {});
      redirectTo(payload.nextPath, fallbackPath);
    } catch {
      window.location.assign(fallbackPath);
    }
  }

  return (
    <button className="secondary-action" disabled={submitting} type="button" onClick={handleLogout}>
      {submitting ? "Đang đăng xuất..." : "Đăng xuất"}
    </button>
  );
}
