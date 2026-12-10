import { formatAmount } from "@/lib/finance/geometric-gradient";
import type { Computed } from "./model";

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className="glass-inset px-4 py-3"
      style={accent ? { borderColor: "rgba(200,121,69,0.4)", background: "rgba(200,121,69,0.1)" } : undefined}
    >
      <p className="field-hint">{label}</p>
      <p className="font-mono-code mt-1 text-lg font-semibold text-[var(--cream)]">{value}</p>
    </div>
  );
}

export function ResultsPanel({ computed }: { computed: Computed }) {
  const { headline } = computed;
  const headlineValue = headline.isCurrency ? formatAmount(headline.value) : String(headline.value);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="pill">Resultado · {headline.symbol}</span>
        {computed.degenerate ? <span className="pill">Caso límite</span> : null}
        <span className="pill font-mono-code" style={{ textTransform: "none" }}>
          {computed.formulaUsed}
        </span>
      </div>

      <div className="glass-strong relative overflow-hidden px-6 py-7">
        <div className="orb" style={{ width: 180, height: 180, top: -60, right: -40, opacity: 0.35 }} />
        <p className="relative text-sm font-medium text-[var(--sand)]">{headline.label} ({headline.symbol})</p>
        <p className="relative mt-1 font-mono-code text-4xl font-bold leading-tight text-[var(--cream)] sm:text-5xl">
          {headline.isCurrency ? <span className="text-2xl text-[var(--muted)] sm:text-3xl">Bs </span> : null}
          {headlineValue}
        </p>
        {computed.note ? <p className="relative mt-3 text-sm text-[var(--muted)]">{computed.note}</p> : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Valor presente (P)" value={`Bs ${formatAmount(computed.P)}`} accent={headline.symbol === "P"} />
        <StatCard label="Valor futuro (F)" value={`Bs ${formatAmount(computed.F)}`} accent={headline.symbol === "F"} />
        <StatCard label="Primer pago (A)" value={`Bs ${formatAmount(computed.input.A)}`} accent={headline.symbol === "A"} />
        <StatCard label="Períodos (n)" value={String(computed.input.n)} accent={headline.symbol === "n"} />
      </div>

      <details className="glass-inset px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--sand)]">
          Ver procedimiento paso a paso
        </summary>
        <ol className="mt-3 space-y-2">
          {computed.steps.map((step, index) => (
            <li key={index} className="text-sm">
              <span className="pill mr-2" style={{ fontSize: "0.62rem" }}>{step.label}</span>
              <span className="font-mono-code break-words text-[var(--cream)]">{step.expression}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
