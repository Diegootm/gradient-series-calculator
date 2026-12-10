import { validateInput } from "../validation";
import type { GeometricGradientInput } from "../types";
import { fFactor } from "./factors";

export function calcFutureValue(input: GeometricGradientInput): number {
  validateInput(input);
  return input.A * fFactor(input.i, input.g, input.n, input.kind);
}
