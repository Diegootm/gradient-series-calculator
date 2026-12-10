import type { FormState, Mode, TargetType } from "./model";
import type { GradientKind } from "@/lib/finance/geometric-gradient";
import { Field } from "./Field";

interface Props {
  form: FormState;
  invalidField: string | null;
  onField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="field-label">{label}</p>
      <div className="seg w-full" style={{ display: "flex" }}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            data-active={value === option.value}
            className="seg-btn"
            style={{ flex: 1, textAlign: "center" }}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function VariablesForm({ form, invalidField, onField }: Props) {
  const mode: Mode = form.mode;
  const needsTarget = mode === "A" || mode === "n";

  return (
    <div className="space-y-5">
      <Segmented<GradientKind>
        label="Tipo de gradiente"
        value={form.kind}
        onChange={(value) => onField("kind", value)}
        options={[
          { value: "creciente", label: "Creciente" },
          { value: "decreciente", label: "Decreciente" },
        ]}
      />

      {needsTarget ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Segmented<TargetType>
            label="Objetivo conocido"
            value={form.targetType}
            onChange={(value) => onField("targetType", value)}
            options={[
              { value: "P", label: "Valor presente (P)" },
              { value: "F", label: "Valor futuro (F)" },
            ]}
          />
          <Field
            id="targetValue"
            label={form.targetType === "P" ? "Valor presente objetivo (P)" : "Valor futuro objetivo (F)"}
            hint="Monto conocido que se desea igualar."
            value={form.targetValue}
            invalid={invalidField === "target" || invalidField === "P" || invalidField === "F"}
            onChange={(value) => onField("targetValue", value)}
            placeholder="0,00"
          />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {mode !== "A" ? (
          <Field
            id="A"
            label="Primer pago (A)"
            hint="Valor del primer flujo de la serie. Debe ser mayor que 0."
            value={form.A}
            invalid={invalidField === "A"}
            onChange={(value) => onField("A", value)}
            placeholder="500000"
          />
        ) : null}

        {mode !== "n" ? (
          <Field
            id="n"
            label="Número de períodos (n)"
            hint="Cantidad de flujos. Entero mayor que 0."
            value={form.n}
            invalid={invalidField === "n"}
            inputMode="numeric"
            onChange={(value) => onField("n", value)}
            placeholder="5"
          />
        ) : null}

        <Field
          id="i"
          label="Tasa de interés por período (i)"
          hint="Tasa de descuento del período. Mayor que -100%."
          value={form.i}
          suffix="%"
          invalid={invalidField === "i"}
          onChange={(value) => onField("i", value)}
          placeholder="6"
        />

        <Field
          id="g"
          label="Tasa de variación (g)"
          hint={
            form.kind === "decreciente"
              ? "Porcentaje de disminución por período (0 ≤ g < 100%)."
              : "Porcentaje de crecimiento por período (g ≥ 0)."
          }
          value={form.g}
          suffix="%"
          invalid={invalidField === "g"}
          onChange={(value) => onField("g", value)}
          placeholder="8"
        />
      </div>
    </div>
  );
}
