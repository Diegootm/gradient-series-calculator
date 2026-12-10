import { ThemeToggle } from "./ThemeToggle";

export function CalculatorHeader() {
  return (
    <header className="relative z-10 reveal reveal-1">
      <div className="glass px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex items-center justify-between gap-3">
          <span className="pill">
            <span className="dot-live" aria-hidden="true" />
            Herramienta interactiva
          </span>
          <ThemeToggle />
        </div>

        <h1 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-[var(--cream)] sm:text-4xl">
          Calculadora de{" "}
          <span className="bg-gradient-to-r from-[var(--orange)] to-[var(--sand)] bg-clip-text text-transparent">
            gradiente geométrico
          </span>
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          Resuelve series geométricas crecientes y decrecientes: calcula valor
          presente, valor futuro, el primer pago o el número de períodos a partir
          de datos reales.
        </p>

        <div className="mt-5 overflow-x-auto">
          <code className="font-mono-code inline-block whitespace-pre rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-[var(--inset-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--sand)] sm:text-[0.8rem]">
{`serie = { A, i, g, n, tipo }
P = Σ Aₖ · (1 + i)⁻ᵏ   ·   F = P · (1 + i)ⁿ`}
          </code>
        </div>
      </div>
    </header>
  );
}
