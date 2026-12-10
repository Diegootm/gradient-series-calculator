import { GradientValidationError } from "./errors";

export function formatAmount(value: number, locale = "es-BO"): string {
  if (!Number.isFinite(value)) {
    throw new GradientValidationError("resultado", "No se puede presentar un resultado que no sea finito");
  }
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(value);
}
