import type { SelectHTMLAttributes } from "react";
import { cx } from "./utils";

export type SelectOption = {
  value: string;
  label: string;
};

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: SelectOption[];
  error?: string;
  hint?: string;
};

export function Select({
  className,
  error,
  hint,
  id,
  label,
  name,
  options,
  required,
  ...props
}: SelectProps) {
  const selectId = id ?? name ?? label.toLowerCase().replace(/\s+/g, "-");
  const helpId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className={cx("ui-field", className)}>
      <label className="ui-label" htmlFor={selectId}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <select
        aria-describedby={[helpId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? "true" : undefined}
        className="ui-select"
        id={selectId}
        name={name}
        required={required}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? (
        <p className="ui-field__hint" id={helpId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="ui-field__error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
