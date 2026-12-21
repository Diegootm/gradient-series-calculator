import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../../../app/api/parse-problem/route";
import {
  extractProblem,
  extractProblemWithGroqFallback,
  mergeWithLocalExtraction,
  PastedTextEngine,
  sanitizeGroqPayload,
} from "../index";
import { enunciadoJubilacion } from "./fixtures/enunciados";

const engine = new PastedTextEngine();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sanitizeGroqPayload", () => {
  it("acepta un payload válido y conserva tipos esperados", () => {
    const result = sanitizeGroqPayload({
      A: null,
      i: 0.08,
      g: 0.06,
      n: 20,
      kind: "creciente",
      unknown: "A",
      targetType: "F",
      targetValue: 1_000_000,
      isGeometricGradient: true,
      notes: "Se interpretó 'un millón' como 1000000.",
    });
    expect(result).toEqual({
      A: null,
      i: 0.08,
      g: 0.06,
      n: 20,
      kind: "creciente",
      unknown: "A",
      targetType: "F",
      targetValue: 1_000_000,
      isGeometricGradient: true,
      notes: "Se interpretó 'un millón' como 1000000.",
    });
  });

  it("descarta tasas fuera de rango, negativos y enums inválidos", () => {
    const result = sanitizeGroqPayload({
      A: -500,
      i: 8, // error típico: porcentaje sin dividir entre 100
      g: -0.05,
      n: 2.5,
      kind: "otro",
      unknown: "X",
      targetType: "F",
      targetValue: 0,
      isGeometricGradient: true,
      notes: "",
    });
    expect(result).toEqual({
      A: null,
      i: null,
      g: null,
      n: null,
      kind: null,
      unknown: null,
      targetType: null,
      targetValue: null,
      isGeometricGradient: true,
      notes: null,
    });
  });

  it("devuelve null para respuestas no-objeto", () => {
    expect(sanitizeGroqPayload(null)).toBeNull();
    expect(sanitizeGroqPayload("hola")).toBeNull();
    expect(sanitizeGroqPayload([1, 2, 3])).toBeNull();
  });
});

describe("mergeWithLocalExtraction", () => {
  it("complementa los campos de Groq y conserva los locales cuando Groq devuelve null", async () => {
    const local = await extractProblem({ kind: "text", data: enunciadoJubilacion }, engine);
    const merged = mergeWithLocalExtraction(
      local,
      {
        A: null,
        i: null, // obliga a conservar el valor local (0.08)
        g: 0.06,
        n: null, // obliga a conservar el valor local (20)
        kind: "creciente",
        unknown: "A",
        targetType: "F",
        targetValue: 1_000_000,
        isGeometricGradient: true,
        notes: null,
      },
      { model: "llama-3.3-70b-versatile", ms: 120 },
    );

    expect(merged.A.value).toBeNull();
    expect(merged.i.value).toBe(0.08);
    expect(merged.n.value).toBe(20);
    expect(merged.g.value).toBe(0.06);
    expect(merged.target.type).toBe("F");
    expect(merged.target.value).toBe(1_000_000);
    expect(merged.engine).toContain("groq");
  });
});

describe("extractProblemWithGroqFallback", () => {
  it("usa la respuesta de Groq cuando el endpoint responde ok", async () => {
    const mockFetch = vi.fn(async () =>
      jsonResponse({
        ok: true,
        model: "llama-3.3-70b-versatile",
        ms: 85,
        data: {
          A: 500_000,
          i: 0.06,
          g: 0.08,
          n: 5,
          kind: "creciente",
          unknown: "P",
          targetType: null,
          targetValue: null,
          isGeometricGradient: true,
          notes: null,
        },
      }),
    );

    const outcome = await extractProblemWithGroqFallback(
      {
        kind: "text",
        data: "Un proyecto rinde medio millón el primer año y sube ocho por ciento anual por cinco años al seis por ciento.",
      },
      engine,
      { fetchImpl: mockFetch as typeof fetch },
    );

    expect(outcome.usedGroq).toBe(true);
    expect(outcome.fallbackReason).toBeNull();
    expect(outcome.extraction.A.value).toBe(500_000);
    expect(outcome.extraction.i.value).toBe(0.06);
    expect(outcome.extraction.g.value).toBe(0.08);
    expect(outcome.extraction.n.value).toBe(5);
    expect(outcome.extraction.unknown.value).toBe("P");
  });

  it("hace fallback automático al parser local cuando Groq devuelve rate_limited o 429", async () => {
    const mockFetch = vi.fn(async () => jsonResponse({ ok: false, reason: "rate_limited" }, 200));

    const outcome = await extractProblemWithGroqFallback(
      { kind: "text", data: enunciadoJubilacion },
      engine,
      { fetchImpl: mockFetch as typeof fetch },
    );

    expect(outcome.usedGroq).toBe(false);
    expect(outcome.fallbackReason).toBe("rate_limited");
    expect(outcome.extraction.i.value).toBe(0.08);
    expect(outcome.extraction.g.value).toBe(0.06);
    expect(outcome.extraction.n.value).toBe(20);
    expect(outcome.extraction.target.value).toBe(1_000_000);

    const mock429 = vi.fn(async () => new Response("Too many requests", { status: 429 }));
    const outcome429 = await extractProblemWithGroqFallback(
      { kind: "text", data: enunciadoJubilacion },
      engine,
      { fetchImpl: mock429 as typeof fetch },
    );
    expect(outcome429.usedGroq).toBe(false);
    expect(outcome429.fallbackReason).toBe("rate_limited");
  });

  it("hace fallback al parser local ante error de red o falta de configuración", async () => {
    const failingFetch = vi.fn(async () => {
      throw new Error("Network down");
    });
    const networkOutcome = await extractProblemWithGroqFallback(
      { kind: "text", data: enunciadoJubilacion },
      engine,
      { fetchImpl: failingFetch as typeof fetch },
    );
    expect(networkOutcome.usedGroq).toBe(false);
    expect(networkOutcome.fallbackReason).toBe("network_error");
    expect(networkOutcome.extraction.n.value).toBe(20);

    const notConfiguredFetch = vi.fn(async () => jsonResponse({ ok: false, reason: "not_configured" }, 200));
    const configOutcome = await extractProblemWithGroqFallback(
      { kind: "text", data: enunciadoJubilacion },
      engine,
      { fetchImpl: notConfiguredFetch as typeof fetch },
    );
    expect(configOutcome.usedGroq).toBe(false);
    expect(configOutcome.fallbackReason).toBe("not_configured");
  });

  it("no llama a la API si el texto está vacío", async () => {
    const mockFetch = vi.fn();
    const outcome = await extractProblemWithGroqFallback(
      { kind: "text", data: "   " },
      engine,
      { fetchImpl: mockFetch as typeof fetch },
    );
    expect(mockFetch).not.toHaveBeenCalled();
    expect(outcome.usedGroq).toBe(false);
    expect(outcome.fallbackReason).toBe("empty_text");
  });
});

describe("POST /api/parse-problem", () => {
  it("devuelve 400 si el texto está vacío", async () => {
    const req = new Request("http://localhost/api/parse-problem", {
      method: "POST",
      body: JSON.stringify({ text: "   " }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, reason: "empty_text" });
  });

  it("devuelve not_configured si no existe GROQ_API_KEY", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const req = new Request("http://localhost/api/parse-problem", {
      method: "POST",
      body: JSON.stringify({ text: "Primer pago de 500 dólares al 6%" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: false, reason: "not_configured" });
  });

  it("interpreta respuesta válida de Groq y maneja límite 429", async () => {
    vi.stubEnv("GROQ_API_KEY", "gsk_test_key");

    const okFetch = vi.fn(async () =>
      jsonResponse({
        choices: [
          {
            message: {
              content: JSON.stringify({
                A: 500,
                i: 0.06,
                g: 0.08,
                n: 5,
                kind: "creciente",
                unknown: "P",
                targetType: null,
                targetValue: null,
                isGeometricGradient: true,
                notes: null,
              }),
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", okFetch);

    const req = new Request("http://localhost/api/parse-problem", {
      method: "POST",
      body: JSON.stringify({ text: "Ingreso de quinientos dólares que crece 8% por 5 años al 6%." }),
    });
    const res = await POST(req);
    const body = (await res.json()) as { ok: boolean; data: { A: number } };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.A).toBe(500);

    vi.stubGlobal("fetch", vi.fn(async () => new Response("rate limit", { status: 429 })));
    const req429 = new Request("http://localhost/api/parse-problem", {
      method: "POST",
      body: JSON.stringify({ text: "Ingreso de quinientos dólares que crece 8% por 5 años al 6%." }),
    });
    const res429 = await POST(req429);
    expect(await res429.json()).toEqual({ ok: false, reason: "rate_limited" });
  });
});
