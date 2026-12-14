const STAFF_REFERENCES = new Set([
  "PN-f46740375485ee9a",
  "PN-41afcd8ab23d8daf",
]);

export function payNowStaffHostAllowed(host: string) {
  const value = String(host || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  return value.endsWith(".vercel.app");
}

export function payNowStaffReference(reference: string) {
  const value = String(reference || "").trim();
  return STAFF_REFERENCES.has(value) ? value : null;
}
