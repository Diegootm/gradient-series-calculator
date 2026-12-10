import { GradientValidationError } from "../errors";
import { getFormulaDetails } from "../formula";
import { validateInput } from "../validation";
import { buildCashFlowSchedule, buildCashFlows } from "./cash-flows";
import { pFactor, fFactor } from "./factors";
import type { CalcStep, CalculationOperation, GradientKind, SolvedPaymentResult } from "../types";

type Target = { P: number } | { F: number };
export type GeometricGradientParameters = { i: number; g: number; n: number; kind: GradientKind };

function getTargetOperation(target: Target): CalculationOperation {
  return "P" in target ? "P" : "F";
}

function calculateAmount(target: Target, params: GeometricGradientParameters): number {
  validateInput({ A: 1, ...params });
  const operation = getTargetOperation(target);
  const targetValue = "P" in target ? target.P : target.F;
  if (!Number.isFinite(targetValue) || targetValue <= 0) {
    throw new GradientValidationError(operation, `${operation} debe ser finito y mayor que 0, se recibió ${targetValue}`);
  }
  const factor = operation === "P"
    ? pFactor(params.i, params.g, params.n, params.kind)
    : fFactor(params.i, params.g, params.n, params.kind);
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new GradientValidationError("factor", "No se puede despejar A porque el factor no es finito y positivo");
  }
  const amount = targetValue / factor;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new GradientValidationError("A", "El primer pago calculado no es finito y positivo");
  }
  return amount;
}

export function solveForA(target: Target, params: GeometricGradientParameters): number {
  return calculateAmount(target, params);
}

export function solveForAResult(target: Target, params: GeometricGradientParameters): SolvedPaymentResult {
  const operation = getTargetOperation(target);
  const targetValue = "P" in target ? target.P : target.F;
  const A = calculateAmount(target, params);
  const input = { A, ...params };
  const formula = getFormulaDetails(input, operation);
  const steps: CalcStep[] = [{ label: "Validación", expression: "Los datos cumplen las reglas del gradiente geométrico" }];
  if (formula.alternativeNote !== null) {
    steps.push({ label: "Sustitución", expression: formula.alternativeNote });
  }
  steps.push(
    { label: "Sustitución", expression: formula.expression },
    { label: "Sustitución", expression: `A = ${targetValue} / (${formula.factor})` },
    { label: "Factor", expression: `Factor ${operation} = ${formula.factor}`, value: formula.factor },
    { label: "Resultado", expression: `A = ${A}`, value: A },
  );
  const cashFlows = buildCashFlows(input);
  return {
    operation: "A",
    targetOperation: operation,
    targetValue,
    value: A,
    A,
    n: params.n,
    degenerate: formula.degenerate,
    formulaUsed: `A_from_${formula.formulaUsed}`,
    steps,
    cashFlows,
    cashFlowSchedule: buildCashFlowSchedule(input),
  };
}
