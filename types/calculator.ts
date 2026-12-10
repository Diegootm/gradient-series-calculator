export interface SeriesParameters {
  interestRate: number;
  growthRate: number;
  periods: number;
}

export interface SeriesInput extends SeriesParameters {
  firstPayment: number;
}

export type TargetType = "present" | "future";

export interface FirstPaymentInput extends SeriesParameters {
  targetValue: number;
  targetType: TargetType;
}

export interface PaymentRow {
  period: number;
  payment: number;
}