export function normalizeText(text: string): string {
  let normalized = text.replace(/\$\s*(?=\d)/g, "$ ");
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
