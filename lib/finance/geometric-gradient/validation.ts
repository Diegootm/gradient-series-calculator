import { GradientValidationError } from "./errors";
import type { GeometricGradientInput } from "./types";

export function validateInput(input: GeometricGradientInput): void {
  const numericFields: ReadonlyArray<"A" | "i" | "g" | "n"> = ["A", "i", "g", "n"];
  for (const field of numericFields) {
    if (!Number.isFinite(input[field])) {
      throw new GradientValidationError(field, `${field} debe ser un número finito, se recibió ${String(input[field])}`);
    }
  }
  if (!Number.isInteger(input.n) || input.n <= 0) {
    throw new GradientValidationError("n", `n debe ser un entero mayor que 0, se recibió ${input.n}`);
  }
  if (input.A <= 0) throw new GradientValidationError("A", `A debe ser mayor que 0, se recibió ${input.A}`);
  if (input.i <= -1) throw new GradientValidationError("i", `i debe ser mayor que -1, se recibió ${input.i}`);
  if (input.g < 0) throw new GradientValidationError("g", `g debe ser mayor o igual que 0, se recibió ${input.g}`);
  if (input.kind !== "creciente" && input.kind !== "decreciente") {
    throw new GradientValidationError("kind", `kind debe ser "creciente" o "decreciente", se recibió ${String(input.kind)}`);
  }
  if (input.kind === "decreciente" && input.g >= 1) {
    throw new GradientValidationError("g", `g debe ser menor que 1 en un gradiente decreciente, se recibió ${input.g}`);
  }
}
