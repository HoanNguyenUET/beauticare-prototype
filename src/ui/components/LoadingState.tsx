export type LoadingStateProps = {
  label?: string;
};

export function LoadingState({ label = "Đang tải dữ liệu..." }: LoadingStateProps) {
  return (
    <div aria-live="polite" className="ui-loading-state" role="status">
      <span aria-hidden="true" className="ui-loading-state__spinner" />
      <span>{label}</span>
    </div>
  );
}
