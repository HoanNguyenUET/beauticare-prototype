import { renderStaffDetailPage } from "@/src/server/business/staffPages";

type StaffDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function BusinessStaffDetailPage({ params }: StaffDetailPageProps) {
  const { id } = await params;
  return renderStaffDetailPage(id);
}
