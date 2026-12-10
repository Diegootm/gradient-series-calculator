export type GradientKind = "creciente" | "decreciente";
export type Unknown = "P" | "F" | "A" | "n";
export type CalculationOperation = "P" | "F";

export interface GeometricGradientInput {
  A: number;
  i: number; // tasa de interés decimal por período
  g: number; // variación decimal por período
  n: number;
  kind: GradientKind;
}

export interface CalcStep {
  label: "Validación" | "Sustitución" | "Factor" | "Resultado";
  expression: string;
  value?: number;
}

export interface CashFlowEntry {
  period: number;
  payment: number;
}

export interface GeometricGradientResult {
  P: number;
  F: number;
  operation: CalculationOperation;
  value: number;
  A: number;
  n: number;
  degenerate: boolean;
  formulaUsed: string;
  steps: CalcStep[];
  cashFlows: number[];
  cashFlowSchedule: CashFlowEntry[];
}

export interface SolvedPaymentResult {
  operation: "A";
  targetOperation: CalculationOperation;
  targetValue: number;
  value: number;
  A: number;
  n: number;
  degenerate: boolean;
  formulaUsed: string;
  steps: CalcStep[];
  cashFlows: number[];
  cashFlowSchedule: CashFlowEntry[];
}
