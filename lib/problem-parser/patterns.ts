export const INTEREST_KEYWORDS: readonly string[] = [
  "interés", "interes", "tasa de interés", "tasa de interes", "tasa", "TMAR", "TIR",
  "costo de capital", "coste de capital", "rendimiento", "rentabilidad", "anual del",
  "capitalización", "capitalizacion", "tasa efectiva", "tasa nominal", "efectiva anual",
  "nominal anual", "tea", "tna", "tasa de descuento", "descuento", "paga un interés",
  "pagando un interés", "a una tasa", "con una tasa", "interés compuesto", "interes compuesto",
];
export const GROWTH_KEYWORDS: readonly string[] = [
  "crece", "crecen", "crecimiento", "aumenta", "aumentan", "aumento", "incrementa",
  "incrementan", "incremento", "se incrementa", "inflación", "inflacion", "gradiente",
  "cada año", "cada anio", "por periodo", "por período", "por año", "anualmente",
  "sube", "suben", "asciende", "ascienden", "mayor", "creciente", "variación", "variacion",
  "razón", "razon", "geométrico", "geometrico", "progresión", "progresion", "escala",
  "se eleva", "elevándose", "elevandose",
];
export const DECREASE_KEYWORDS: readonly string[] = [
  "disminuye", "disminuyen", "disminución", "disminucion", "decrece", "decrecen",
  "decreciente", "reduce", "reducen", "reducción", "reduccion", "deflación", "deflacion",
  "baja", "bajan", "cae", "caen", "decremento", "descenso", "desciende", "merma",
  "depreciación", "depreciacion", "decae", "menor", "mengua",
];
export const AMOUNT_KEYWORDS: readonly string[] = [
  "$", "ingreso", "ingresos", "depósito", "deposito", "primer", "primera", "inicial",
  "renta", "pago", "pagos", "flujo", "flujos", "cuota", "cuotas", "abono", "abonos",
  "aporte", "aportes", "aportación", "aportacion", "monto", "importe", "cantidad",
  "sueldo", "salario", "beneficio", "beneficios", "costo", "coste", "valor",
  "dólar", "dolar", "dólares", "dolares", "millón", "millon", "millones", "pesos",
  "euros", "capital", "ahorro", "fondo", "meta", "primer pago", "primer año",
];
export const PERIOD_KEYWORDS: readonly string[] = [
  "años", "anios", "año", "anio", "periodos", "periodo", "períodos", "período",
  "meses", "mes", "semestres", "semestre", "trimestres", "trimestre", "bimestres",
  "bimestre", "quincenas", "quincena", "semanas", "semana", "días", "dias",
  "durante", "próximos", "proximos", "siguientes", "plazo", "dentro de", "horizonte",
  "a lo largo de", "por espacio de", "al cabo de", "término de", "termino de",
];
export const UNKNOWN_PATTERNS: readonly RegExp[] = [
  /¿?cu[aá]l/i, /calcule/i, /determine/i, /determinar/i, /hallar/i, /halle/i,
  /encuentre/i, /encontrar/i, /obtenga/i, /obtener/i, /averig[uü]e/i, /averiguar/i,
  /cu[aá]nto/i, /qu[eé]\s+(valor|cantidad|monto|cuota|pago)/i, /\b[PFAn]\s*=\s*\?/i,
];
/** Señales de que el enunciado pide un valor futuro como meta/objetivo. */
export const FUTURE_TARGET_KEYWORDS: readonly string[] = [
  "acumular", "acumule", "reunir", "reúna", "reuna", "al final", "dentro de",
  "futuro", "jubil", "ahorrar", "ahorre", "meta de", "llegar a", "tener",
  "disponer de", "cuando deje de trabajar", "al cabo",
];
/** Señales de que el enunciado pide un valor presente como meta/objetivo. */
export const PRESENT_TARGET_KEYWORDS: readonly string[] = [
  "valor presente", "valor actual", "hoy", "en la actualidad", "bono",
  "cuánto vale", "cuanto vale", "cuánto pagar", "cuanto pagar", "precio justo",
  "equivalente hoy", "comprar hoy",
];
export function foldAccents(value: string): string { return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("es"); }
