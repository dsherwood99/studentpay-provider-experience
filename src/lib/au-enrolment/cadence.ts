export function cadenceAdverb(frequency?: string | null) {
  if (frequency === "Fortnightly" || frequency === "fortnightly") return "fortnightly";
  if (frequency === "Monthly" || frequency === "monthly") return "monthly";
  return "weekly";
}

export function cadencePeriod(frequency?: string | null) {
  const adverb = cadenceAdverb(frequency);
  if (adverb === "fortnightly") return "fortnight";
  if (adverb === "monthly") return "month";
  return "week";
}

export function cadenceTitle(frequency?: string | null) {
  const adverb = cadenceAdverb(frequency);
  return adverb.charAt(0).toUpperCase() + adverb.slice(1);
}

export function cadenceStudentLabel(frequency?: string | null) {
  if (cadenceAdverb(frequency) === "monthly") return "Monthly (every 30 days)";
  return cadenceTitle(frequency);
}

export function cadenceIntervalDays(frequency?: string | null) {
  const adverb = cadenceAdverb(frequency);
  if (adverb === "fortnightly") return 14;
  if (adverb === "monthly") return 30;
  return 7;
}

export function addIsoDays(iso: string, days: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match || !Number.isInteger(days)) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
