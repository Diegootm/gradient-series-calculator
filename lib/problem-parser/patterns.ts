export const INTEREST_KEYWORDS: readonly string[] = ["interés", "tasa de interés", "TMAR", "costo de capital", "rendimiento", "anual del", "capitalización"];
export const GROWTH_KEYWORDS: readonly string[] = ["crece", "crecimiento", "aumenta", "incrementa", "inflación", "gradiente", "cada año", "por periodo", "anualmente"];
export const DECREASE_KEYWORDS: readonly string[] = ["disminuye", "decrece", "reduce", "deflación", "decreciente", "baja", "cae"];
export const AMOUNT_KEYWORDS: readonly string[] = ["$", "ingreso", "depósito", "primer", "inicial", "renta", "pago", "flujo"];
export const PERIOD_KEYWORDS: readonly string[] = ["años", "año", "periodos", "periodo", "meses", "durante", "próximos", "plazo"];
export const UNKNOWN_PATTERNS: readonly RegExp[] = [/¿?cu[aá]l/i, /calcule/i, /determine/i, /hallar/i, /\b[PFAn]\s*=\s*\?/i];
export function foldAccents(value: string): string { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es"); }
