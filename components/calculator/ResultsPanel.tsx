import { formatAmount } from "@/lib/finance/geometric-gradient";
import type { Computed } from "./model";

function formatEs(value: number, maxDecimals = 6): string {
  return new Intl.NumberFormat("es-BO", {
    maximumFractionDigits: maxDecimals,
    useGrouping: true,
  }).format(value);
}

function Fraction({ num, den }: { num: React.ReactNode; den: React.ReactNode }) {
  return (
    <span className="inline-flex flex-col items-center align-middle leading-tight">
      <span className="border-b border-[var(--sand)] px-1.5 pb-0.5">{num}</span>
      <span className="px-1.5 pt-0.5">{den}</span>
    </span>
  );
}

function EngineerFormula({ computed }: { computed: Computed }) {
  const { input, degenerate, mode } = computed;
  const isGrowing = input.kind === "creciente";
  const sign = isGrowing ? "+" : "−";
  const caseName = isGrowing ? "G.G.C. : g(+)" : "G.G.D. : g(−)";
  const targetOp =
    mode === "F" || computed.formulaUsed.startsWith("A_from_F") || computed.formulaUsed.startsWith("F_")
      ? "F"
      : "P";
  const iStr = formatEs(input.i, 6);
  const gStr = formatEs(input.g, 6);
  const aStr = formatAmount(input.A);
  const nStr = String(input.n);

  const formulaNode = degenerate ? (
    targetOp === "P" ? (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span>P =</span>
        <Fraction
          num={<span>{nStr} · {aStr}</span>}
          den={<span>1 + {iStr}</span>}
        />
      </span>
    ) : (
      <span>
        F = {nStr} · {aStr} · (1 + {iStr})<sup>{input.n - 1}</sup>
      </span>
    )
  ) : targetOp === "P" ? (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span>P = {aStr} ·</span>
      <span className="inline-flex items-center gap-0.5">
        <span className="text-xl font-light text-[var(--sand)]">[</span>
        <Fraction
          num={
            <span>
              1 − (1 {sign} {gStr})<sup>{nStr}</sup> · (1 + {iStr})<sup>−{nStr}</sup>
            </span>
          }
          den={<span>{iStr} {isGrowing ? "−" : "+"} {gStr}</span>}
        />
        <span className="text-xl font-light text-[var(--sand)]">]</span>
      </span>
    </span>
  ) : (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span>F = {aStr} ·</span>
      <span className="inline-flex items-center gap-0.5">
        <span className="text-xl font-light text-[var(--sand)]">[</span>
        <Fraction
          num={
            <span>
              (1 + {iStr})<sup>{nStr}</sup> − (1 {sign} {gStr})<sup>{nStr}</sup>
            </span>
          }
          den={<span>{iStr} {isGrowing ? "−" : "+"} {gStr}</span>}
        />
        <span className="text-xl font-light text-[var(--sand)]">]</span>
      </span>
    </span>
  );

  return (
    <div className="mb-3 space-y-2 border-b border-[var(--glass-border)] pb-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
        <span className="pill" style={{ textTransform: "none" }}>{caseName}</span>
        {degenerate ? <span className="pill">{isGrowing ? "i = g" : "i + g = 0"}</span> : null}
        <span className="font-mono-code">
          X<sub>n</sub> = A<sub>1</sub> · (1 {sign} g)<sup>n−1</sup>
        </span>
      </div>
      <div className="overflow-x-auto py-1 font-mono-code text-sm text-[var(--cream)]">
        {formulaNode}
      </div>
    </div>
  );
}

function formatStepExpression(expression: string): string {
  return expression.replace(/(\d)\.(\d+)/g, "$1,$2");
}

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
        <div className="mt-3">
          <EngineerFormula computed={computed} />
          <ol className="space-y-2">
            {computed.steps.map((step, index) => (
              <li key={index} className="text-sm">
                <span className="pill mr-2" style={{ fontSize: "0.62rem" }}>{step.label}</span>
                <span className="font-mono-code break-words text-[var(--cream)]">
                  {formatStepExpression(step.expression)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </div>
  );
}
