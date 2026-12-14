const STAFF_REFERENCES = new Set([
  "PN-f46740375485ee9a",
  "PN-41afcd8ab23d8daf",
]);

const PUBLIC_HOSTS = new Set([
  "studentpay-academy-australia-demo.vercel.app",
  "enrol.academyaustralia.com",
  "www.academyaustralia.com",
  "academyaustralia.com",
]);

const PROTECTED_DEPLOYMENT = /^studentpay-academy-australia-demo-(?:[a-z0-9]+-)?student-pay\.vercel\.app$/;

export function payNowStaffHosts(host: string) {
  return String(host || "")
    .split(",")
    .map((part) => part.trim().toLowerCase().replace(/:\d+$/, ""))
    .filter(Boolean);
}

export function payNowStaffHostAllowed(host: string) {
  const values = payNowStaffHosts(host);
  if (values.length === 0 || values.some((value) => PUBLIC_HOSTS.has(value))) return false;
  return values.every((value) => PROTECTED_DEPLOYMENT.test(value));
}

export function payNowStaffReference(reference: string) {
  const value = String(reference || "").trim();
  return STAFF_REFERENCES.has(value) ? value : null;
}
