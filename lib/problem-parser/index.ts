export type { ExtractedField, NumericCandidate, ProblemExtraction, ClassifiedField, ClassifiedFields, TargetField } from "./types";
export type { GradientKind, GeometricGradientInput, Unknown } from "../finance/geometric-gradient/types";
export type { OcrEngine, OcrInput, OcrResult } from "./ocr/engine";
export { PastedTextEngine, TesseractEngine, preloadTesseractWorker, MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS, preprocessImage } from "./ocr";
export { normalizeText, normalizeNumber, wordsToNumber, expandSpelledNumbers } from "./normalize";
export { tokenize } from "./tokenize";
export { scoreCandidate } from "./score";
export { classify } from "./classify";
export { detectKind } from "./detect-kind";
export { detectUnknown } from "./detect-unknown";
export { extractProblem, toGradientInput } from "./extract";
export { extractProblemWithGroqFallback, type HybridExtractionOptions, type HybridExtractionResult } from "./hybrid";
export {
  DEFAULT_GROQ_MODEL,
  GROQ_ENDPOINT,
  GROQ_SYSTEM_PROMPT,
  mergeWithLocalExtraction,
  sanitizeGroqPayload,
  type GroqFallbackReason,
  type GroqParsedPayload,
} from "./groq";
