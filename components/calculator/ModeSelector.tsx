import type { Mode } from "./model";

const MODES: { value: Mode; label: string; help: string }[] = [
  { value: "P", label: "Valor presente", help: "Calcular P" },
  { value: "F", label: "Valor futuro", help: "Calcular F" },
  { value: "A", label: "Primer pago", help: "Despejar A" },
  { value: "n", label: "N.º de períodos", help: "Despejar n" },
];

export function ModeSelector({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="field-label">¿Qué deseas calcular?</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist">
        {MODES.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={mode === item.value}
            data-active={mode === item.value}
            className="seg-btn justify-center text-center"
            style={{ display: "flex", flexDirection: "column", gap: 2, borderRadius: "var(--radius-sm)", padding: "0.6rem 0.5rem" }}
            onClick={() => onChange(item.value)}
          >
            <span>{item.label}</span>
            <span className="font-mono-code text-[0.68rem] opacity-80">{item.help}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
