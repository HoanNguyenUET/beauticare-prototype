import type { InputHTMLAttributes } from "react";
import { cx } from "./utils";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label: string;
  error?: string;
  hint?: string;
};

export function Input({ className, error, hint, id, label, name, required, ...props }: InputProps) {
  const inputId = id ?? name ?? label.toLowerCase().replace(/\s+/g, "-");
  const helpId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className={cx("ui-field", className)}>
      <label className="ui-label" htmlFor={inputId}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <input
        aria-describedby={[helpId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? "true" : undefined}
        className="ui-input"
        id={inputId}
        name={name}
        required={required}
        {...props}
      />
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
