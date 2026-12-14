/** Academy currently allows only the server default. A wider window needs an explicit policy. */
export function academyFirstWeeklyWindow(defaultIso: string) {
  return {
    min: defaultIso,
    max: defaultIso,
    weekdaysOnly: true as const,
    policy: "default_only" as const,
  };
}

export function academyDateStillCurrent(selectedIso: string, defaultIso: string) {
  return selectedIso === defaultIso;
}
