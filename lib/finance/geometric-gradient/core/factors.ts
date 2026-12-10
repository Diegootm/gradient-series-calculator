import { ratesAreEqual } from "../rates";
import type { GradientKind } from "../types";

export function pFactor(i: number, g: number, n: number, kind: GradientKind): number {
  if (kind === "creciente") {
    if (ratesAreEqual(i, g)) {
      // Valor presente de una serie uniforme equivalente cuando i = g.
      return n / (1 + i);
    }
    // Valor presente de un gradiente geométrico creciente con tasas distintas.
    return (1 - (1 + g) ** n * (1 + i) ** -n) / (i - g);
  }
  if (ratesAreEqual(i, -g)) {
    // Valor presente uniforme equivalente cuando i + g = 0.
    return n / (1 + i);
  }
  // Valor presente de un gradiente geométrico decreciente.
  return (1 - (1 - g) ** n * (1 + i) ** -n) / (i + g);
}

export function fFactor(i: number, g: number, n: number, kind: GradientKind): number {
  if (kind === "creciente") {
    if (ratesAreEqual(i, g)) {
      // Valor futuro de una serie uniforme equivalente cuando i = g.
      return n * (1 + i) ** (n - 1);
    }
    // Valor futuro de un gradiente geométrico creciente con tasas distintas.
    return ((1 + i) ** n - (1 + g) ** n) / (i - g);
  }
  if (ratesAreEqual(i, -g)) {
    // Valor futuro uniforme equivalente cuando i + g = 0.
    return n * (1 + i) ** (n - 1);
  }
  // Valor futuro de un gradiente geométrico decreciente.
  return ((1 + i) ** n - (1 - g) ** n) / (i + g);
}
