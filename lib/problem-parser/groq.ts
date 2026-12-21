import type { ExtractedField, GradientKind, ProblemExtraction, TargetField, Unknown } from "./types";

export const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

export type GroqFallbackReason =
  | "not_configured"
  | "rate_limited"
  | "upstream_error"
  | "network_error"
  | "invalid_response"
  | "empty_text";

export interface GroqParsedPayload {
  A: number | null;
  i: number | null;
  g: number | null;
  n: number | null;
  kind: GradientKind | null;
  unknown: Unknown | null;
  targetType: "P" | "F" | null;
  targetValue: number | null;
  isGeometricGradient: boolean;
  notes: string | null;
}

export const GROQ_SYSTEM_PROMPT = `Eres un experto en ingeniería económica que interpreta enunciados en español (incluidos textos con errores leves de OCR) de series con gradiente geométrico.

Debes responder EXCLUSIVAMENTE con un objeto JSON válido con exactamente estas claves:
{
  "A": number | null,
  "i": number | null,
  "g": number | null,
  "n": number | null,
  "kind": "creciente" | "decreciente" | null,
  "unknown": "P" | "F" | "A" | "n" | null,
  "targetType": "P" | "F" | null,
  "targetValue": number | null,
  "isGeometricGradient": boolean,
  "notes": string | null
}

Reglas estrictas:
1. Convierte cualquier número escrito en palabras en español a número puro (ej.: "un millón" -> 1000000, "medio millón" -> 500000, "quinientos mil" -> 500000, "dos mil quinientos" -> 2500, "ocho por ciento" -> 0.08, "veinte años" -> 20).
2. Corrige errores típicos de OCR en dígitos (ej.: "l000" -> 1000, "500 OOO" -> 500000, "5.115,89" -> 5115.89, "0,66 %" -> 0.0066).
3. "i" (tasa de interés por período) y "g" (tasa de variación geométrica por período) SIEMPRE se devuelven en decimal positivo (ej.: 8% -> 0.08, 6% -> 0.06, 0,66% -> 0.0066). Si el enunciado dice que disminuye/decrece 5%, devuelve "g": 0.05 y "kind": "decreciente".
4. "n" es un número entero positivo de períodos (ej.: 5, 12, 20). Si el enunciado pregunta cuántos períodos/pagos/años, pon "unknown": "n" y "n": null.
5. "A" es el primer pago o flujo del período 1. Si el enunciado pregunta cuánto debe ser el primer depósito/pago/cuota para alcanzar una meta, pon "unknown": "A", "A": null, y coloca el monto meta en "targetValue" con "targetType": "F" (si es meta futura/acumular/jubilación) o "P" (si es valor presente/actual/bono/préstamo).
6. Si "unknown" es "n", coloca el valor presente o futuro conocido en "targetValue" y su tipo ("P" o "F") en "targetType".
7. Si pregunta por el valor presente/actual equivalente, pon SIEMPRE "unknown": "P". Si pregunta por el valor futuro/acumulado/ahorrado al final, pon SIEMPRE "unknown": "F".
8. Si no puedes determinar un dato con certeza, devuelve null en ese campo (no inventes valores).
9. Si el texto claramente NO trata de una serie con gradiente geométrico, pon "isGeometricGradient": false.
10. "notes" puede contener una breve observación en español o null.`;

function parsePositiveNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

function parseRate(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 1) return null;
  return value;
}

function parsePeriods(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 1) return null;
  return Math.round(value) === value ? value : null;
}

function parseKind(value: unknown): GradientKind | null {
  return value === "creciente" || value === "decreciente" ? value : null;
}

function parseUnknown(value: unknown): Unknown | null {
  return value === "P" || value === "F" || value === "A" || value === "n" ? value : null;
}

function parseTargetType(value: unknown): "P" | "F" | null {
  return value === "P" || value === "F" ? value : null;
}

/** Valida y limpia la respuesta JSON de Groq antes de usarla en la aplicación. */
export function sanitizeGroqPayload(raw: unknown): GroqParsedPayload | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const unknown = parseUnknown(obj.unknown);
  const targetValue = parsePositiveNumber(obj.targetValue);
  const targetType = targetValue !== null ? parseTargetType(obj.targetType) : null;
  const isGeometricGradient = typeof obj.isGeometricGradient === "boolean" ? obj.isGeometricGradient : true;
  const notes = typeof obj.notes === "string" && obj.notes.trim() !== "" ? obj.notes.trim().slice(0, 240) : null;

  return {
    A: parsePositiveNumber(obj.A),
    i: parseRate(obj.i),
    g: parseRate(obj.g),
    n: parsePeriods(obj.n),
    kind: parseKind(obj.kind),
    unknown,
    targetType,
    targetValue,
    isGeometricGradient,
    notes,
  };
}

function pickField<T>(groqValue: T | null, localField: ExtractedField<T>, source: string): ExtractedField<T> {
  if (groqValue !== null) {
    return { value: groqValue, confidence: 0.9, source };
  }
  return localField;
}

/**
 * Combina la interpretación de Groq con el resultado del parser local (diccionario + regex).
 * Groq tiene prioridad cuando devuelve un campo válido; si devuelve null, se conserva
 * lo que haya encontrado el parser local.
 */
export function mergeWithLocalExtraction(
  local: ProblemExtraction,
  groq: GroqParsedPayload,
  meta: { model: string; ms: number },
): ProblemExtraction {
  const sourceLabel = `Groq (${meta.model})`;
  const unknown = pickField(groq.unknown, local.unknown, sourceLabel);
  const kind = pickField(groq.kind, local.kind, sourceLabel);
  const i = pickField(groq.i, local.i, sourceLabel);
  const g = pickField(groq.g, local.g, sourceLabel);

  // Cuando la incógnita detectada es A o n y Groq devuelve una meta clara,
  // evitamos conservar un valor local equivocado en ese campo.
  const A: ExtractedField<number> =
    groq.unknown === "A" && groq.A === null
      ? { value: null, confidence: 0, source: null }
      : pickField(groq.A, local.A, sourceLabel);

  const n: ExtractedField<number> =
    groq.unknown === "n" && groq.n === null
      ? { value: null, confidence: 0, source: null }
      : pickField(groq.n, local.n, sourceLabel);

  const target: TargetField =
    groq.targetValue !== null
      ? {
          type: groq.targetType ?? local.target.type ?? "F",
          value: groq.targetValue,
          confidence: 0.9,
          source: sourceLabel,
        }
      : local.target;

  const warnings: string[] = [];
  if (!groq.isGeometricGradient) {
    warnings.push("El texto no parece un problema de gradiente geométrico.");
  }
  const missingRequired =
    (unknown.value !== "A" && A.value === null) ||
    i.value === null ||
    g.value === null ||
    (unknown.value !== "n" && n.value === null);
  if (missingRequired) {
    warnings.push("Faltan uno o más campos obligatorios para resolver el gradiente geométrico.");
  }
  if (local.warnings.some((warning) => warning.includes("confianza del OCR"))) {
    warnings.push("La confianza del OCR es baja; revise el texto reconocido.");
  }
  if (groq.notes !== null) {
    warnings.push(groq.notes);
  }

  return {
    A,
    i,
    g,
    n,
    kind,
    unknown,
    target,
    rawText: local.rawText,
    normalizedText: local.normalizedText,
    warnings,
    engine: `${local.engine} + groq (${meta.model})`,
    ms: local.ms + meta.ms,
  };
}
