import type { BadgeTone } from "@/src/ui/components/Badge";

export const staffRoleLabels: Record<string, string> = {
  MANAGER: "Quản lý",
  RECEPTIONIST: "Lễ tân",
  TECHNICIAN: "Thợ",
  ACCOUNTANT: "Kế toán"
};

export const staffStatusLabels: Record<string, string> = {
  CREATED: "Chưa kích hoạt",
  ACTIVE: "Đang hoạt động",
  LOCKED: "Đã khóa"
};

export const staffStatusTones: Record<string, BadgeTone> = {
  CREATED: "warning",
  ACTIVE: "success",
  LOCKED: "danger"
};

export const staffRoleOptions = [
  { value: "RECEPTIONIST", label: "Lễ tân" },
  { value: "TECHNICIAN", label: "Thợ" },
  { value: "ACCOUNTANT", label: "Kế toán" },
  { value: "MANAGER", label: "Quản lý" }
];

export const managerTemplateOptions = [
  { value: "FULL_MANAGER", label: "Full Manager" },
  { value: "OPERATIONS_MANAGER", label: "Operations Manager" },
  { value: "CUSTOM", label: "Custom" }
];

export const configurablePermissionLabels: Record<string, string> = {
  "staff.create": "Tạo và sửa nhân viên",
  "staff.delete": "Khóa nhân viên",
  "staff.reset_password": "Reset mật khẩu",
  "salon.config": "Cấu hình salon"
};
