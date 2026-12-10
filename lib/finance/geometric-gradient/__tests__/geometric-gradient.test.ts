import { describe, expect, it } from "vitest";
import { buildCashFlowSchedule, calcPresentValue, calculateGradient, discountedCashFlows, formatAmount, GradientValidationError, pFactor, solve, solveForA, solveForAResult, solveForN, type GeometricGradientInput } from "../index";

const base: GeometricGradientInput = { A: 500000, i: 0.06, g: 0.08, n: 5, kind: "creciente" };

describe("gradiente geométrico", () => {
  it("calcula el valor presente de clase", () => {
    expect(pFactor(0.06, 0.08, 5, "creciente")).toBeCloseTo(4.89837, 4);
    expect(calcPresentValue(base)).toBeCloseTo(2449185.6, 0);
  });
  it("despeja A desde F", () => {
    expect(solveForA({ F: 1000000 }, { i: 0.08, g: 0.06, n: 20, kind: "creciente" })).toBeCloseTo(13756.84, 0);
  });
  it("usa la rama degenerada y conserva la equivalencia", () => {
    const result = solve({ A: 1000, i: 0.08, g: 0.08, n: 10, kind: "creciente" });
    expect(result.P).toBe(10 * 1000 / 1.08);
    expect(result.degenerate).toBe(true);
    expect(Number.isFinite(result.P) && Number.isFinite(result.F)).toBe(true);
    expect(result.F).toBeCloseTo(result.P * 1.08 ** 10, 8);
  });
  it("calcula decreciente comparando flujos descontados", () => {
    const input: GeometricGradientInput = { A: 1000, i: 0.1, g: 0.05, n: 5, kind: "decreciente" };
    const manual: number[] = [];
    for (let k = 1; k <= input.n; k += 1) manual.push(input.A * (1 - input.g) ** (k - 1) / (1 + input.i) ** k);
    expect(solve(input).P).toBeCloseTo(manual.reduce((sum, value) => sum + value, 0), 10);
  });
  it("mantiene la invariante en los casos de cálculo", () => {
    const cases: GeometricGradientInput[] = [base, { A: 1000, i: 0.08, g: 0.08, n: 10, kind: "creciente" }, { A: 1000, i: 0.1, g: 0.05, n: 5, kind: "decreciente" }];
    for (const input of cases) expect(solve(input).F).toBeCloseTo(solve(input).P * (1 + input.i) ** input.n, 6);
  });
  it("rechaza campos fuera de rango", () => {
    const cases: Array<[GeometricGradientInput, string]> = [
      [{ ...base, n: 2.5 }, "n"], [{ ...base, A: 0 }, "A"], [{ ...base, i: -1 }, "i"], [{ ...base, g: -0.1 }, "g"],
      [{ ...base, kind: "decreciente", g: 1 }, "g"], [{ ...base, i: Number.NaN }, "i"],
    ];
    for (const [input, field] of cases) {
      try { solve(input); expect.fail("Debió lanzar error"); } catch (error) {
        expect(error).toBeInstanceOf(GradientValidationError);
        if (error instanceof GradientValidationError) expect(error.field).toBe(field);
      }
    }
  });
  it("recupera n mediante bisección", () => {
    const P = solve(base).P;
    expect(solveForN({ P }, { A: base.A, i: base.i, g: base.g, kind: base.kind }).rounded).toBe(5);
  });
  it("expone flujos descontados", () => expect(discountedCashFlows(base)).toHaveLength(5));
  it("resuelve los casos de interés cero y variación cero", () => {
    const kinds: GeometricGradientInput["kind"][] = ["creciente", "decreciente"];
    for (const kind of kinds) {
      const input: GeometricGradientInput = { A: 250, i: 0, g: 0, n: 4, kind };
      const result = solve(input);
      expect(result.P).toBe(1000);
      expect(result.F).toBe(1000);
      expect(result.degenerate).toBe(true);
      expect(result.cashFlows).toEqual([250, 250, 250, 250]);
    }
  });
  it("mantiene pagos uniformes cuando la variación es cero", () => {
    const kinds: GeometricGradientInput["kind"][] = ["creciente", "decreciente"];
    for (const kind of kinds) {
      const flows = solve({ A: 120, i: 0.05, g: 0, n: 3, kind }).cashFlows;
      expect(flows).toEqual([120, 120, 120]);
    }
  });
  it("selecciona presente o futuro y construye sustitución de esa operación", () => {
    const result = calculateGradient(base, "F");
    expect(result.operation).toBe("F");
    expect(result.value).toBe(result.F);
    expect(result.steps.at(-1)?.expression).toBe(`F = ${result.F}`);
    expect(result.steps.find(step => step.label === "Sustitución")?.expression.startsWith("F =")).toBe(true);
  });
  it("despeja A con pasos y recupera el objetivo sin redondear", () => {
    const input: GeometricGradientInput = { A: 1000, i: 0.08, g: 0.06, n: 20, kind: "creciente" };
    const target = solve(input, "F").F;
    const solved = solveForAResult({ F: target }, { i: input.i, g: input.g, n: input.n, kind: input.kind });
    expect(solved.operation).toBe("A");
    expect(solved.value).toBe(solved.A);
    expect(solve({ ...input, A: solved.A }, "F").F).toBeCloseTo(target, 7);
    expect(solved.steps.at(-1)?.expression).toBe(`A = ${solved.A}`);
  });
  it("enumera los flujos con período inicial 1 y conserva su cantidad", () => {
    const schedule = buildCashFlowSchedule(base);
    expect(schedule).toHaveLength(base.n);
    expect(schedule[0]).toEqual({ period: 1, payment: base.A });
    expect(schedule.map(row => row.period)).toEqual([1, 2, 3, 4, 5]);
  });
  it("formatea resultados con separadores españoles y dos decimales", () => {
    expect(formatAmount(1234567.8)).toBe("1.234.567,80");
  });
});
