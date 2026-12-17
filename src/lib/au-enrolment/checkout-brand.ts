const LOCAL_LOGO = "/providers/academy-australia/academy-australia-logo.png";

const ACADEMY_HOSTS = new Set([
  "www.academyaustralia.com",
  "academyaustralia.com",
  "enrol.academyaustralia.com",
]);

/** Use a same-site public asset. A remote optimiser request is what broke the header logo. */
export function checkoutLogoSrc(configured: string | undefined, fallback = LOCAL_LOGO) {
  const value = String(configured || "").trim();
  if (!value) return fallback;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (!ACADEMY_HOSTS.has(host)) return fallback;
    if (url.pathname.startsWith("/providers/") || url.pathname.startsWith("/nz-enrolment/")) {
      return url.pathname;
    }
    if (url.pathname === "/assets/academy-australia-logo.png") return fallback;
  } catch {
    return fallback;
  }
  return fallback;
}

export function providerCheckoutIcon(providerCode: string | undefined) {
  if (providerCode === "ACADEMYAU" || providerCode === "ACADEMY_AUSTRALIA") {
    return "/providers/academy-australia/favicon.png";
  }
  return null;
}
