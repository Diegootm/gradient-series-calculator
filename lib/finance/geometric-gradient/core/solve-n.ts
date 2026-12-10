import { GradientValidationError } from "../errors";
import { pFactor, fFactor } from "./factors";
import type { GradientKind } from "../types";

type Parameters = { A: number; i: number; g: number; kind: GradientKind };
type Target = { P: number } | { F: number };
const TOLERANCE = 1e-7;
const MAX_ITERATIONS = 200;
const MAX_N = 1000;

export function solveForN(target: Target, params: Parameters): { exact: number; rounded: number; iterations: number } {
  const desired = "P" in target ? target.P : target.F;
  if (!Number.isFinite(desired) || desired <= 0) {
    throw new GradientValidationError("target", "El valor objetivo debe ser finito y mayor que 0");
  }
  const fn = (n: number): number => ("P" in target
    ? params.A * pFactor(params.i, params.g, n, params.kind)
    : params.A * fFactor(params.i, params.g, n, params.kind));
  const lowValue = fn(1);
  const highValue = fn(MAX_N);
  const increasing = highValue > lowValue;
  for (let step = 1; step <= 20; step += 1) {
    const left = 1 + (MAX_N - 1) * (step - 1) / 20;
    const right = 1 + (MAX_N - 1) * step / 20;
    const a = fn(left);
    const b = fn(right);
    if (!Number.isFinite(a) || !Number.isFinite(b) || (increasing ? b < a : b > a)) {
      throw new GradientValidationError("n", "No hay solución con esos parámetros: la función no es monótona en [1, 1000]");
    }
  }
  const minimum = Math.min(lowValue, highValue);
  const maximum = Math.max(lowValue, highValue);
  if (desired < minimum || desired > maximum) {
    throw new GradientValidationError("target", "No hay solución con esos parámetros: el objetivo está fuera del rango para n entre 1 y 1000");
  }
  let lo = 1;
  let hi = MAX_N;
  let mid = lo;
  let iterations = 0;
  while (iterations < MAX_ITERATIONS && hi - lo > TOLERANCE) {
    mid = (lo + hi) / 2;
    const value = fn(mid);
    if ((value < desired) === increasing) lo = mid;
    else hi = mid;
    iterations += 1;
  }
  const exact = (lo + hi) / 2;
  return { exact, rounded: Math.round(exact), iterations };
}
