import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./utils";

export type ToastTone = "success" | "warning" | "danger" | "info";

export type ToastProps = HTMLAttributes<HTMLDivElement> & {
  tone?: ToastTone;
  title?: string;
  action?: ReactNode;
};

export function Toast({ action, children, className, title, tone = "info", ...props }: ToastProps) {
  return (
    <div className={cx("ui-toast", `ui-toast--${tone}`, className)} role="alert" {...props}>
      <div>
        {title ? <p className="ui-toast__title">{title}</p> : null}
        {children ? <div className="ui-toast__body">{children}</div> : null}
      </div>
      {action ? <div className="ui-toast__action">{action}</div> : null}
    </div>
  );
}
