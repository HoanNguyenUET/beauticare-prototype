import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BusinessRole } from "@prisma/client";
import { AccessDeniedPage } from "@/src/ui/business/BusinessFeaturePage";
import {
  CreateStaffForm,
  ManagerPermissionsForm,
  StaffActionPanel,
  StaffEditForm
} from "@/src/ui/business/StaffForms";
import {
  staffRoleLabels,
  staffStatusLabels,
  staffStatusTones
} from "@/src/ui/business/staffLabels";
import { Badge } from "@/src/ui/components/Badge";
import { Card } from "@/src/ui/components/Card";
import { DataList, DataTable } from "@/src/ui/components/DataTable";
import {
  getStaffDetailForContext,
  getStaffListForContext
} from "@/src/server/business/staffService";
import { getBusinessShellContextFromCookies } from "@/src/server/business/context";

function StaffStatusBadge({ status }: { status: string }) {
  return <Badge tone={staffStatusTones[status] ?? "neutral"}>{staffStatusLabels[status] ?? status}</Badge>;
}

function StaffRoleBadge({ role }: { role: string }) {
  return <Badge tone="info">{staffRoleLabels[role] ?? role}</Badge>;
}

export async function renderStaffListPage() {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    redirect("/business/login");
  }

  const data = await getStaffListForContext(context);

  if (!data) {
    return <AccessDeniedPage routeId="staff" />;
  }

  const pendingCount = data.staff.filter((staff) => staff.status === "CREATED").length;
  const lockedCount = data.staff.filter((staff) => staff.status === "LOCKED").length;

  return (
    <section className="business-page" aria-labelledby="staff-list-title">
      <div className="business-page__header">
        <div>
          <p className="eyebrow">Tài khoản nhân viên</p>
          <h1 id="staff-list-title">Nhân viên</h1>
          <p>Quản lý tên đăng nhập, vai trò, trạng thái và reset mật khẩu bằng QR.</p>
        </div>
        {data.capabilities.canCreate ? (
          <Link className="ui-button ui-button--primary ui-button--md" href="/business/staff/new">
            <span className="ui-button__icon">
              <Plus aria-hidden="true" size={18} />
            </span>
            <span>Thêm nhân viên</span>
          </Link>
        ) : null}
      </div>

      <div className="feature-stats">
        <div className="stat-tile">
          <span>Tổng nhân viên</span>
          <strong>{data.staff.length}</strong>
          <p>Không bao gồm Owner chính</p>
        </div>
        <div className="stat-tile">
          <span>Chưa kích hoạt</span>
          <strong>{pendingCount}</strong>
          <p>Cần đăng nhập và đổi mật khẩu</p>
        </div>
        <div className="stat-tile">
          <span>Đã khóa</span>
          <strong>{lockedCount}</strong>
          <p>Dữ liệu lịch sử vẫn được giữ</p>
        </div>
      </div>

      <Card title="Danh sách nhân viên" description="Tên đăng nhập dùng mã salon cố định.">
        <DataTable
          caption="Danh sách tài khoản nhân viên"
          columns={[
            {
              key: "name",
              header: "Nhân viên",
              render: (staff) => (
                <div>
                  <Link className="text-link" href={`/business/staff/${staff.id}`}>
                    {staff.name}
                  </Link>
                  <p className="staff-table-meta">{staff.username}</p>
                </div>
              )
            },
            {
              key: "role",
              header: "Vai trò",
              render: (staff) => <StaffRoleBadge role={staff.role} />
            },
            {
              key: "phone",
              header: "Số điện thoại",
              render: (staff) => staff.phone
            },
            {
              key: "status",
              header: "Trạng thái",
              render: (staff) => <StaffStatusBadge status={staff.status} />
            },
            {
              key: "action",
              header: "Chi tiết",
              render: (staff) => (
                <Link className="text-link" href={`/business/staff/${staff.id}`}>
                  Mở
                </Link>
              )
            }
          ]}
          getRowKey={(staff) => staff.id}
          rows={data.staff}
        />
      </Card>
    </section>
  );
}

export async function renderStaffCreatePage() {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    redirect("/business/login");
  }

  const data = await getStaffListForContext(context);

  if (!data?.capabilities.canCreate) {
    return <AccessDeniedPage routeId="staff" />;
  }

  return (
    <section className="business-page business-page--narrow" aria-labelledby="staff-create-title">
      <div className="business-page__header">
        <div>
          <p className="eyebrow">Tài khoản nhân viên</p>
          <h1 id="staff-create-title">Thêm nhân viên</h1>
          <p>Username tự sinh theo mã salon {context.salon.code}. Số điện thoại là bắt buộc.</p>
        </div>
      </div>
      <Card title="Thông tin đăng nhập" description="Mật khẩu tạm sẽ hiển thị một lần sau khi tạo.">
        <CreateStaffForm canCreateManager={context.account.role === BusinessRole.OWNER} />
      </Card>
    </section>
  );
}

export async function renderStaffDetailPage(staffId: string) {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    redirect("/business/login");
  }

  const data = await getStaffDetailForContext(context, staffId);

  if (!data) {
    notFound();
  }

  const auditItems = data.auditLogs.map((log) => ({
    id: log.id,
    title: log.action,
    description: new Date(log.createdAt).toLocaleString("vi-VN"),
    meta: log.after ? JSON.stringify(log.after) : undefined
  }));

  return (
    <section className="business-page" aria-labelledby="staff-detail-title">
      <div className="business-page__header">
        <div>
          <p className="eyebrow">Chi tiết nhân viên</p>
          <h1 id="staff-detail-title">{data.staff.name}</h1>
          <p>
            Tên đăng nhập <strong>{data.staff.username}</strong>
          </p>
        </div>
        <div className="staff-detail-badges">
          <StaffRoleBadge role={data.staff.role} />
          <StaffStatusBadge status={data.staff.status} />
        </div>
      </div>

      <div className="staff-detail-grid">
        <Card title="Thông tin tài khoản" description="Phone bắt buộc, email dùng làm contact/sync key.">
          <StaffEditForm canEdit={data.capabilities.canEdit} staff={data.staff} />
        </Card>

        <Card title="Thao tác vận hành" description="Reset QR là mô phỏng MVP, không dùng camera scanner trong app.">
          <StaffActionPanel
            canLock={data.capabilities.canLock}
            canReactivate={data.capabilities.canReactivate}
            canResetPassword={data.capabilities.canResetPassword}
            staff={data.staff}
          />
        </Card>

        {data.staff.role === "MANAGER" ? (
          <Card title="Phân quyền Manager" description="Chỉ Owner được bật/tắt các quyền có thể cấu hình.">
            <ManagerPermissionsForm canEdit={data.capabilities.canEditPermissions} staff={data.staff} />
          </Card>
        ) : null}

        <Card title="Hoạt động gần đây" description="Audit log tạo/sửa/khóa/mở/reset/phân quyền.">
          <DataList emptyText="Chưa có hoạt động" items={auditItems} />
        </Card>
      </div>
    </section>
  );
}
