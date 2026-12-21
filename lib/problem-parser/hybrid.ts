import { extractProblem } from "./extract";
import {
  mergeWithLocalExtraction,
  sanitizeGroqPayload,
  type GroqFallbackReason,
} from "./groq";
import type { OcrEngine, OcrInput } from "./ocr/engine";
import type { ProblemExtraction } from "./types";

export interface HybridExtractionResult {
  extraction: ProblemExtraction;
  usedGroq: boolean;
  fallbackReason: GroqFallbackReason | null;
}

export interface HybridExtractionOptions {
  endpoint?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface ParseApiResponse {
  ok?: unknown;
  data?: unknown;
  model?: unknown;
  ms?: unknown;
  reason?: unknown;
}

const VALID_REASONS: ReadonlySet<GroqFallbackReason> = new Set([
  "not_configured",
  "rate_limited",
  "upstream_error",
  "network_error",
  "invalid_response",
  "empty_text",
]);

function asReason(value: unknown): GroqFallbackReason {
  if (typeof value === "string" && VALID_REASONS.has(value as GroqFallbackReason)) {
    return value as GroqFallbackReason;
  }
  return "upstream_error";
}

/**
 * Ejecuta primero el flujo existente (Tesseract/texto + diccionario/regex) y luego
 * intenta complementar la interpretación con Groq a través del endpoint interno.
 * Si Groq no está configurado, alcanza el límite gratuito o falla, devuelve
 * automáticamente el resultado local sin interrumpir al usuario.
 */
export async function extractProblemWithGroqFallback(
  input: OcrInput,
  engine: OcrEngine,
  options: HybridExtractionOptions = {},
): Promise<HybridExtractionResult> {
  const local = await extractProblem(input, engine);
  if (local.rawText.trim() === "") {
    return { extraction: local, usedGroq: false, fallbackReason: "empty_text" };
  }

  const endpoint = options.endpoint ?? "/api/parse-problem";
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 9000;

  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: local.rawText }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.status === 429) {
      return { extraction: local, usedGroq: false, fallbackReason: "rate_limited" };
    }
    if (!response.ok) {
      return { extraction: local, usedGroq: false, fallbackReason: "upstream_error" };
    }

    const body = (await response.json()) as ParseApiResponse;
    if (body.ok !== true) {
      return { extraction: local, usedGroq: false, fallbackReason: asReason(body.reason) };
    }

    const sanitized = sanitizeGroqPayload(body.data);
    if (sanitized === null) {
      return { extraction: local, usedGroq: false, fallbackReason: "invalid_response" };
    }

    const model = typeof body.model === "string" && body.model.trim() !== "" ? body.model : "groq";
    const ms = typeof body.ms === "number" && Number.isFinite(body.ms) && body.ms >= 0 ? body.ms : 0;

    return {
      extraction: mergeWithLocalExtraction(local, sanitized, { model, ms }),
      usedGroq: true,
      fallbackReason: null,
    };
  } catch {
    return { extraction: local, usedGroq: false, fallbackReason: "network_error" };
  }
}
