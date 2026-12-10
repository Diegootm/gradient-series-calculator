import type { CashFlowEntry, GeometricGradientInput } from "../types";

export function buildCashFlows(input: GeometricGradientInput): number[] {
  const ratio = input.kind === "creciente" ? 1 + input.g : 1 - input.g;
  return Array.from({ length: input.n }, (_, index) => input.A * ratio ** index);
}

export function buildCashFlowSchedule(input: GeometricGradientInput): CashFlowEntry[] {
  return buildCashFlows(input).map((payment, index) => ({ period: index + 1, payment }));
}

export function discountedCashFlows(input: GeometricGradientInput): number[] {
  return buildCashFlows(input).map((flow, index) => flow / (1 + input.i) ** (index + 1));
}
