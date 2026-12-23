import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "academy_nz_api_demo";

export type NzApiDemoSession = {
  providerOrderId: string;
  checkoutId: string;
  checkoutToken: string;
  opportunityId: string;
  ddaId: string;
  paymentOption: "payment_plan" | "pay_in_full";
  firstPaymentDate: string;
  studentFirstName: string;
  agreementVersion: string;
  agreementKey: string;
  agreementHash: string;
};

function secret(): string {
  const value =
    process.env.NZ_ENROLMENT_SESSION_SECRET?.trim() ||
    process.env.ENROLMENT_CHECKOUT_SESSION_SECRET?.trim() ||
    "";
  if (value.length < 16) {
    throw new Error("NZ API demo session secret is not configured.");
  }
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export async function writeNzApiDemoSession(
  session: NzApiDemoSession,
): Promise<void> {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString(
    "base64url",
  );
  const store = await cookies();
  store.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
}

export async function readNzApiDemoSession(): Promise<NzApiDemoSession | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value || "";
  const split = raw.lastIndexOf(".");
  if (split <= 0) {
    return null;
  }
  const payload = raw.slice(0, split);
  const signature = raw.slice(split + 1);
  const expected = sign(payload);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }
  try {
    return JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as NzApiDemoSession;
  } catch {
    return null;
  }
}
