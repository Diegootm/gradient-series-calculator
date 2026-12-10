import { describe, expect, it } from "vitest";
import { extractProblem, normalizeNumber, normalizeText, PastedTextEngine, toGradientInput, wordsToNumber } from "../index";
import { enunciadoJubilacion, enunciadoMunicipal } from "./fixtures/enunciados";
const engine = new PastedTextEngine();

describe("normalización", () => {
  it("normaliza miles, decimales, confusiones y porcentajes", () => {
    expect(normalizeNumber("$ 1 000")).toBe(1000);
    expect(normalizeNumber("5.115,89")).toBe(5115.89);
    expect(normalizeNumber("l000")).toBe(1000);
    expect(normalizeText("8 %")).toContain("8%");
  });
});

describe("palabras-número en español", () => {
  it("convierte combinaciones escritas con letras", () => {
    expect(wordsToNumber("un millon")).toBe(1_000_000);
    expect(wordsToNumber("dos millones")).toBe(2_000_000);
    expect(wordsToNumber("dos mil quinientos")).toBe(2500);
    expect(wordsToNumber("ciento veinte")).toBe(120);
    expect(wordsToNumber("quinientos mil")).toBe(500_000);
    expect(wordsToNumber("banco")).toBeNull();
  });
  it("expande montos en dígitos dentro del texto", () => {
    expect(normalizeText("1 millón de dólares")).toContain("1000000");
    expect(normalizeText("medio millón")).toContain("500000");
    expect(normalizeText("500 mil pesos")).toContain("500000");
    expect(normalizeText("un millón de euros")).toContain("1000000");
  });
  it("entiende el porcentaje escrito con palabras", () => {
    expect(normalizeText("8 por ciento")).toContain("8%");
  });
  it("no altera los artículos sueltos", () => {
    expect(normalizeText("un banco local")).toContain("un banco local");
  });
});
describe("extracción de problemas", () => {
  it("extrae el enunciado municipal", async () => {
    const result = await extractProblem({ kind: "text", data: enunciadoMunicipal }, engine);
    expect(result.A.value).toBe(500000); expect(result.g.value).toBe(0.08); expect(result.n.value).toBe(5);
    expect(result.i.value).toBe(0.06); expect(result.kind.value).toBe("creciente"); expect(result.unknown.value).toBe("P");
  });
  it("extrae tasas, periodos y monto objetivo de jubilación", async () => {
    const result = await extractProblem({ kind: "text", data: enunciadoJubilacion }, engine);
    expect(result.i.value).toBe(0.08); expect(result.g.value).toBe(0.06); expect(result.n.value).toBe(20);
    expect(result.kind.value).toBe("creciente"); expect(result.unknown.value).toBe("A");
  });
  it("detecta un gradiente decreciente", async () => {
    const result = await extractProblem({ kind: "text", data: "El pago disminuye 5% cada año durante 4 años con interés de 8%." }, engine);
    expect(result.kind.value).toBe("decreciente");
  });
  it("reconoce la meta futura escrita con palabras", async () => {
    const result = await extractProblem({ kind: "text", data: enunciadoJubilacion }, engine);
    expect(result.unknown.value).toBe("A");
    expect(result.target.type).toBe("F");
    expect(result.target.value).toBe(1_000_000);
  });
  it("reconoce más vocabulario de decrecimiento", async () => {
    const result = await extractProblem({ kind: "text", data: "La renta decrece un 4% anual durante 6 años, con una tasa de descuento del 9%." }, engine);
    expect(result.kind.value).toBe("decreciente");
    expect(result.i.value).toBe(0.09);
    expect(result.g.value).toBe(0.04);
  });
  it("avisa cuando no hay datos ni señales del dominio", async () => {
    const result = await extractProblem({ kind: "text", data: "Hola, este texto no contiene números." }, engine);
    expect(result.A.value).toBeNull(); expect(result.i.confidence).toBe(0); expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings).toContain("El texto no parece un problema de gradiente geométrico.");
  });
  it("construye el input solo cuando están todos los campos", async () => {
    const result = await extractProblem({ kind: "text", data: enunciadoMunicipal }, engine);
    expect(toGradientInput(result).ok).toBe(true);
  });
});
