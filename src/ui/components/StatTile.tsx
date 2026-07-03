import type { ReactNode } from "react";
import { cx } from "./utils";

export type StatTileTone = "neutral" | "success" | "warning" | "danger" | "info";

export type StatTileProps = {
  label: string;
  value: string;
  hint?: string;
  tone?: StatTileTone;
  icon?: ReactNode;
};

export function StatTile({ hint, icon, label, tone = "neutral", value }: StatTileProps) {
  return (
    <div className={cx("ui-stat-tile", `ui-stat-tile--${tone}`)}>
      <div className="ui-stat-tile__header">
        <span>{label}</span>
        {icon ? <span className="ui-stat-tile__icon">{icon}</span> : null}
      </div>
      <strong>{value}</strong>
      {hint ? <p>{hint}</p> : null}
    </div>
  );
}
