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
