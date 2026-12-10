import { foldAccents } from "./patterns";

/** Valores de palabras-número (claves sin acentos ni mayúsculas). */
const WORD_UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6,
  siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14,
  quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
  veintiuno: 21, veintiun: 21, veintiuna: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28,
  veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70,
  ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200,
  trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600,
  setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800,
  novecientos: 900, novecientas: 900,
};
// Incluye variantes acentuadas porque la coincidencia ocurre sobre el texto original.
const ACCENTED_WORDS: readonly string[] = ["millón", "dieciséis", "veintidós", "veintitrés", "veintiséis"];
const NUMBER_WORDS: readonly string[] = [
  ...Object.keys(WORD_UNITS), ...ACCENTED_WORDS, "medio", "media", "mil", "millon", "millones", "y",
];
// Alternativas de la expresión: más largas primero para evitar coincidencias parciales.
const WORD_ALTERNATION = [...NUMBER_WORDS].sort((a, b) => b.length - a.length).join("|");
const WORD_RUN = new RegExp(`\\b(?:${WORD_ALTERNATION})(?:\\s+(?:${WORD_ALTERNATION}))*\\b`, "gi");
const DIGIT_SCALE = /(\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)\s+(millones|millón|millon|mil)\b/gi;
const HALF_SCALE = /\b(medio|media)\s+(millones|millón|millon|mil)\b/gi;

/** Convierte una secuencia de palabras-número en español a su valor numérico. */
export function wordsToNumber(run: string): number | null {
  const tokens = foldAccents(run).trim().split(/\s+/).filter(Boolean);
  let total = 0;
  let group = 0;
  let fraction = 0;
  let any = false;
  for (const token of tokens) {
    if (token === "y") continue;
    if (token === "medio" || token === "media") { fraction += 0.5; any = true; continue; }
    if (token in WORD_UNITS) { group += WORD_UNITS[token]; any = true; continue; }
    if (token === "mil") { group = (group === 0 ? 1 : group) * 1000; total += group; group = 0; any = true; continue; }
    if (token === "millon" || token === "millones") { total = (total + (group === 0 ? 1 : group)) * 1_000_000; group = 0; any = true; continue; }
    return null;
  }
  return any ? total + group + fraction : null;
}

function scaleOf(word: string): number { return /mill/i.test(word) ? 1_000_000 : 1000; }
function digits(value: number): string { return Number.isInteger(value) ? String(value) : String(value); }

/** Reemplaza montos escritos con palabras ("1 millón", "un millón", "dos mil") por dígitos. */
export function expandSpelledNumbers(text: string): string {
  let out = text.replace(/\bpor\s*ciento\b/gi, "%").replace(/\bporciento\b/gi, "%");
  out = out.replace(HALF_SCALE, (_, _half: string, scaleWord: string) => digits(0.5 * scaleOf(scaleWord)));
  out = out.replace(DIGIT_SCALE, (match, numberPart: string, scaleWord: string) => {
    const base = normalizeNumber(numberPart);
    return base === null ? match : digits(base * scaleOf(scaleWord));
  });
  out = out.replace(WORD_RUN, (run) => {
    const tokens = foldAccents(run).trim().split(/\s+/);
    // No tocar artículos sueltos ("un", "una") ni conectores ("y") aislados.
    if (tokens.length === 1 && ["un", "uno", "una", "y", "media"].includes(tokens[0])) return run;
    const value = wordsToNumber(run);
    return value === null ? run : digits(value);
  });
  return out;
}

export function normalizeText(text: string): string {
  let normalized = expandSpelledNumbers(text);
  normalized = normalized.replace(/\$\s*(?=\d)/g, "$ ");
  normalized = normalized.replace(/(?<=\d)[ .](?=\d{3}(?:\D|$))/g, "");
  normalized = normalized.replace(/(\d{1,3}(?:\.\d{3})+),(\d+)/g, (_, integer: string, fraction: string) => `${integer.replace(/\./g, "")}.${fraction}`);
  normalized = normalized.replace(/(?<=\d),(?=\d)/g, ".");
  normalized = normalized.replace(/(?<=\d)[OoIlISB](?=\d)/g, character => ({ O: "0", o: "0", I: "1", l: "1", i: "1", S: "5", B: "8" })[character] ?? character);
  normalized = normalized.replace(/\s+%/g, "%").replace(/%\s+/g, "% ");
  return normalized.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, " ").trim();
}
export function normalizeNumber(raw: string): number | null {
  const cleaned = raw.replace(/[$%\s]/g, "").replace(/[Oo]/g, "0").replace(/[Il]/g, "1").replace(/S/g, "5").replace(/B/g, "8");
  const normalized = /\.\d{3}(?:,|$)/.test(cleaned) ? cleaned.replace(/\./g, "").replace(",", ".") : cleaned.replace(/,/g, ".");
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
