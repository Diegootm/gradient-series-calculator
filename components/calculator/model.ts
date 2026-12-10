import {
  GradientValidationError,
  type CalcStep,
  type CashFlowEntry,
  type GeometricGradientInput,
  type GradientKind,
  percentToDecimal,
  solve,
  solveForAResult,
  solveForN,
  discountedCashFlows,
} from "@/lib/finance/geometric-gradient";

export type Mode = "P" | "F" | "A" | "n";
export type TargetType = "P" | "F";

export interface FormState {
  mode: Mode;
  kind: GradientKind;
  A: string;
  i: string;
  g: string;
  n: string;
  targetType: TargetType;
  targetValue: string;
}

export interface Computed {
  mode: Mode;
  headline: { symbol: string; label: string; value: number; isCurrency: boolean };
  input: GeometricGradientInput;
  P: number;
  F: number;
  degenerate: boolean;
  formulaUsed: string;
  steps: CalcStep[];
  cashFlowSchedule: CashFlowEntry[];
  discounted: number[];
  note: string | null;
}

export type ComputeResult =
  | { ok: true; computed: Computed }
  | { ok: false; field: string; message: string };

export const EMPTY_FORM: FormState = {
  mode: "P",
  kind: "creciente",
  A: "",
  i: "",
  g: "",
  n: "",
  targetType: "P",
  targetValue: "",
};

/** Convierte "1.234,56" o "1234.56" a número. Devuelve NaN si no es válido. */
export function parseNumber(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === "") return Number.NaN;
  let normalized = trimmed.replace(/\s/g, "");
  const hasComma = normalized.includes(",");
  const hasDot = normalized.includes(".");
  if (hasComma && hasDot) {
    // El último separador es el decimal.
    if (normalized.lastIndexOf(",") > normalized.lastIndexOf(".")) {
      normalized = normalized.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = normalized.replace(/,/g, "");
    }
  } else if (hasComma) {
    normalized = normalized.replace(",", ".");
  }
  return Number(normalized);
}

function req(raw: string, field: string, label: string): number {
  const value = parseNumber(raw);
  if (!Number.isFinite(value)) {
    throw new GradientValidationError(field, `Ingresa un valor numérico válido para ${label}.`);
  }
  return value;
}

/**
 * Ejecuta el cálculo usando exclusivamente las funciones existentes de la
 * librería (solve / solveForAResult / solveForN). No reimplementa fórmulas.
 */
export function compute(form: FormState): ComputeResult {
  try {
    const kind = form.kind;
    const i = percentToDecimal(req(form.i, "i", "la tasa de interés"));
    const g = percentToDecimal(req(form.g, "g", "la tasa de variación"));

    if (form.mode === "P" || form.mode === "F") {
      const A = req(form.A, "A", "el primer pago");
      const n = req(form.n, "n", "el número de períodos");
      const input: GeometricGradientInput = { A, i, g, n, kind };
      const result = solve(input, form.mode);
      const symbol = form.mode;
      const label = form.mode === "P" ? "Valor presente" : "Valor futuro";
      return {
        ok: true,
        computed: {
          mode: form.mode,
          headline: { symbol, label, value: result.value, isCurrency: true },
          input,
          P: result.P,
          F: result.F,
          degenerate: result.degenerate,
          formulaUsed: result.formulaUsed,
          steps: result.steps,
          cashFlowSchedule: result.cashFlowSchedule,
          discounted: discountedCashFlows(input),
          note: null,
        },
      };
    }

    if (form.mode === "A") {
      const n = req(form.n, "n", "el número de períodos");
      const targetValue = req(form.targetValue, "target", "el valor objetivo");
      const params = { i, g, n, kind };
      const target = form.targetType === "P" ? { P: targetValue } : { F: targetValue };
      const solved = solveForAResult(target, params);
      const input: GeometricGradientInput = { A: solved.A, i, g, n, kind };
      const full = solve(input);
      return {
        ok: true,
        computed: {
          mode: "A",
          headline: { symbol: "A", label: "Primer pago", value: solved.A, isCurrency: true },
          input,
          P: full.P,
          F: full.F,
          degenerate: solved.degenerate,
          formulaUsed: solved.formulaUsed,
          steps: solved.steps,
          cashFlowSchedule: full.cashFlowSchedule,
          discounted: discountedCashFlows(input),
          note: `Primer pago despejado a partir del ${form.targetType === "P" ? "valor presente" : "valor futuro"} objetivo.`,
        },
      };
    }

    // form.mode === "n"
    const A = req(form.A, "A", "el primer pago");
    const targetValue = req(form.targetValue, "target", "el valor objetivo");
    const params = { A, i, g, kind };
    const target = form.targetType === "P" ? { P: targetValue } : { F: targetValue };
    const sol = solveForN(target, params);
    const n = sol.rounded;
    const input: GeometricGradientInput = { A, i, g, n, kind };
    const full = solve(input);
    return {
      ok: true,
      computed: {
        mode: "n",
        headline: { symbol: "n", label: "Número de períodos", value: n, isCurrency: false },
        input,
        P: full.P,
        F: full.F,
        degenerate: full.degenerate,
        formulaUsed: full.formulaUsed,
        steps: full.steps,
        cashFlowSchedule: full.cashFlowSchedule,
        discounted: discountedCashFlows(input),
        note: `Valor exacto por bisección: n ≈ ${sol.exact.toFixed(3)} (${sol.iterations} iteraciones). Se muestra el entero más cercano.`,
      },
    };
  } catch (error) {
    if (error instanceof GradientValidationError) {
      return { ok: false, field: error.field, message: error.message };
    }
    return { ok: false, field: "interno", message: "Ocurrió un error inesperado al calcular." };
  }
}
