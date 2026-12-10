import { validateInput } from "../validation";
import type { GeometricGradientInput } from "../types";
import { pFactor } from "./factors";

export function calcPresentValue(input: GeometricGradientInput): number {
  validateInput(input);
  return input.A * pFactor(input.i, input.g, input.n, input.kind);
}
