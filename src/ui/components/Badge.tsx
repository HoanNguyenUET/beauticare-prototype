import type { HTMLAttributes } from "react";
import { cx } from "./utils";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

export function Badge({ children, className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span className={cx("ui-badge", `ui-badge--${tone}`, className)} {...props}>
      {children}
    </span>
  );
}
