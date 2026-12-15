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
  return /^PN-[a-f0-9]{16}$/.test(value) ? value : null;
}

export function payNowStaffContact(contactId: string) {
  const value = String(contactId || "").trim();
  return /^[a-zA-Z0-9]{15,18}$/.test(value) ? value : null;
}
