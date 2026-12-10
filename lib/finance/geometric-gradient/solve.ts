import { GradientValidationError } from "./errors";
import { validateInput } from "./validation";
import { calcFutureValue } from "./core/future-value";
import { calcPresentValue } from "./core/present-value";
import { buildCashFlowSchedule, buildCashFlows } from "./core/cash-flows";
import { buildSteps } from "./steps";
import { getFormulaDetails } from "./formula";
import type { CalculationOperation, GeometricGradientInput, GeometricGradientResult } from "./types";

export function solve(input: GeometricGradientInput, operation: CalculationOperation = "P"): GeometricGradientResult {
  validateInput(input);
  if (operation !== "P" && operation !== "F") {
    throw new GradientValidationError("operation", `La operación debe ser P o F, se recibió ${String(operation)}`);
  }
  const P = calcPresentValue(input);
  const F = calcFutureValue(input);
  const expectedF = P * (1 + input.i) ** input.n;
  const relativeDifference = Math.abs(F - expectedF) / Math.max(Math.abs(expectedF), Number.MIN_VALUE);
  if (!Number.isFinite(P) || !Number.isFinite(F) || relativeDifference > 1e-6) {
    throw new GradientValidationError("interno", "Error interno: no se cumple la equivalencia entre valor presente y valor futuro");
  }
  const details = getFormulaDetails(input, operation);
  const value = operation === "P" ? P : F;
  const result: GeometricGradientResult = {
    P,
    F,
    operation,
    value,
    A: input.A,
    n: input.n,
    degenerate: details.degenerate,
    formulaUsed: details.formulaUsed,
    steps: [],
    cashFlows: buildCashFlows(input),
    cashFlowSchedule: buildCashFlowSchedule(input),
  };
  result.steps = buildSteps(input, result);
  return result;
}

export function calculateGradient(input: GeometricGradientInput, operation: CalculationOperation): GeometricGradientResult {
  return solve(input, operation);
}
