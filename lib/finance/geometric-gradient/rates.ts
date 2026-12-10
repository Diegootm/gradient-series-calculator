export const RATE_EPSILON = 1e-10;

export function ratesAreEqual(i: number, g: number): boolean {
  return Math.abs(i - g) < RATE_EPSILON;
}

export function percentToDecimal(p: number): number {
  return p / 100;
}

export function decimalToPercent(d: number): number {
  return d * 100;
}
