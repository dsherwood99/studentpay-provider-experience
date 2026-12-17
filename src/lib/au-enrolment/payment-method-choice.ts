import { cadenceAdverb, cadencePeriod, cadenceStudentLabel } from "./cadence.ts";

export function formatAud(cents: number) {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(cents / 100);
}

export function paymentPlanChoiceLines(input: {
  weeklyCents: number;
  installments: number;
  upfrontCents: number;
  totalCents: number;
  frequency?: string | null;
}) {
  const adverb = cadenceAdverb(input.frequency);
  const amount = adverb === "monthly"
    ? `${formatAud(input.weeklyCents)} ${cadenceStudentLabel(input.frequency)}`
    : `${formatAud(input.weeklyCents)} per ${cadencePeriod(input.frequency)}`;
  const upfront = input.upfrontCents === 0 ? "$0 upfront" : `${formatAud(input.upfrontCents)} upfront`;
  return {
    amount,
    detail: `${input.installments} ${adverb} payments · ${upfront}`,
    total: `${formatAud(input.totalCents)} total`,
  };
}
