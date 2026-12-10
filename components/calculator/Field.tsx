interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  suffix?: string;
  invalid?: boolean;
  inputMode?: "decimal" | "numeric";
}

export function Field({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  suffix,
  invalid,
  inputMode = "decimal",
}: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="field-label block">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          className="field-input"
          style={suffix ? { paddingRight: "3rem" } : undefined}
          value={value}
          placeholder={placeholder}
          aria-invalid={invalid ? "true" : undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {suffix ? <span className="field-suffix">{suffix}</span> : null}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
