import { ratesAreEqual } from "./rates";
import { fFactor, pFactor } from "./core/factors";
import type { CalculationOperation, GeometricGradientInput } from "./types";

export interface FormulaDetails {
  factor: number;
  degenerate: boolean;
  formulaUsed: string;
  expression: string;
  alternativeNote: string | null;
}

export function getFormulaDetails(input: GeometricGradientInput, operation: CalculationOperation): FormulaDetails {
  const factor = operation === "P"
    ? pFactor(input.i, input.g, input.n, input.kind)
    : fFactor(input.i, input.g, input.n, input.kind);
  const rateMatch = input.kind === "creciente"
    ? ratesAreEqual(input.i, input.g)
    : ratesAreEqual(input.i, -input.g);
  const degenerate = rateMatch;
  const suffix = input.kind === "creciente"
    ? degenerate ? "i_eq_g" : "i_ne_g"
    : degenerate ? "i_plus_g_eq_0" : "standard";
  const formulaUsed = `${operation}_${input.kind}_${suffix}`;
  const amount = input.A;
  const expression = input.kind === "creciente"
    ? degenerate
      ? operation === "P"
        ? `P = ${amount} · ${input.n} / (1 + ${input.i})`
        : `F = ${amount} · ${input.n} · (1 + ${input.i})^(${input.n} − 1)`
      : operation === "P"
        ? `P = ${amount} · [1 − (1 + ${input.g})^${input.n}(1 + ${input.i})^−${input.n}] / (${input.i} − ${input.g})`
        : `F = ${amount} · [(1 + ${input.i})^${input.n} − (1 + ${input.g})^${input.n}] / (${input.i} − ${input.g})`
    : degenerate
      ? operation === "P"
        ? `P = ${amount} · ${input.n} / (1 + ${input.i})`
        : `F = ${amount} · ${input.n} · (1 + ${input.i})^(${input.n} − 1)`
      : operation === "P"
        ? `P = ${amount} · [1 − (1 − ${input.g})^${input.n}(1 + ${input.i})^−${input.n}] / (${input.i} + ${input.g})`
        : `F = ${amount} · [(1 + ${input.i})^${input.n} − (1 − ${input.g})^${input.n}] / (${input.i} + ${input.g})`;
  const alternativeNote = degenerate
    ? input.kind === "creciente"
      ? "i = g produce una indeterminación 0/0; se aplicó la fórmula límite."
      : "i + g = 0 produce una indeterminación 0/0; se aplicó la fórmula límite."
    : null;
  return { factor, degenerate, formulaUsed, expression, alternativeNote };
}
