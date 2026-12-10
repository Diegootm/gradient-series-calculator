import type { CalcStep, GeometricGradientInput, GeometricGradientResult } from "./types";
import { getFormulaDetails } from "./formula";

export function buildSteps(input: GeometricGradientInput, result: GeometricGradientResult): CalcStep[] {
  const details = getFormulaDetails(input, result.operation);
  const steps: CalcStep[] = [{ label: "Validación", expression: "Los datos cumplen las reglas del gradiente geométrico" }];
  if (details.alternativeNote !== null) {
    steps.push({ label: "Sustitución", expression: details.alternativeNote });
  }
  steps.push(
    { label: "Sustitución", expression: details.expression },
    { label: "Factor", expression: `Factor ${result.operation} = ${details.factor}`, value: details.factor },
    { label: "Resultado", expression: `${result.operation} = ${result.value}`, value: result.value },
  );
  return steps;
}
