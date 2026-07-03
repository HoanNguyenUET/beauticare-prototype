"use client";

import { Button } from "@/src/ui/components/Button";
import { EmptyState } from "@/src/ui/components/EmptyState";

export default function ClientError({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <EmptyState
      action={
        <Button onClick={reset} variant="secondary">
          Thử lại
        </Button>
      }
      description="Có lỗi xảy ra. Vui lòng thử lại."
      title="Chưa tải được dữ liệu"
    />
  );
}
