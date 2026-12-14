const STAFF_REFERENCES = new Set([
  "PN-f46740375485ee9a",
  "PN-41afcd8ab23d8daf",
]);

export function payNowStaffHostAllowed(host: string) {
  return String(host || "")
    .split(",")
    .map((part) => part.trim().toLowerCase().replace(/:\d+$/, ""))
    .some((value) => value.endsWith(".vercel.app"));
}

export function payNowStaffReference(reference: string) {
  const value = String(reference || "").trim();
  return STAFF_REFERENCES.has(value) ? value : null;
}
