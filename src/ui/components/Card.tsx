import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./utils";

export type CardProps = HTMLAttributes<HTMLElement> & {
  title?: string;
  description?: string;
  action?: ReactNode;
};

export function Card({ action, children, className, description, title, ...props }: CardProps) {
  return (
    <section className={cx("ui-card", className)} {...props}>
      {title || description || action ? (
        <div className="ui-card__header">
          <div>
            {title ? <h2 className="ui-card__title">{title}</h2> : null}
            {description ? <p className="ui-card__description">{description}</p> : null}
          </div>
          {action ? <div className="ui-card__action">{action}</div> : null}
        </div>
      ) : null}
      {children ? <div className="ui-card__body">{children}</div> : null}
    </section>
  );
}
