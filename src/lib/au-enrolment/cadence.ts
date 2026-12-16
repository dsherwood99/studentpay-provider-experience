export function cadenceAdverb(frequency?: string | null) {
  if (frequency === "Fortnightly" || frequency === "fortnightly") return "fortnightly";
  if (frequency === "Monthly" || frequency === "monthly") return "monthly";
  return "weekly";
}

export function cadenceTitle(frequency?: string | null) {
  const adverb = cadenceAdverb(frequency);
  return adverb.charAt(0).toUpperCase() + adverb.slice(1);
}
