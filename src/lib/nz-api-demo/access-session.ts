import { cookies } from "next/headers";
import {
  NZ_API_DEMO_ACCESS_COOKIE,
  academyNzApiDemoAdmissionError,
  nzApiDemoAccessCookieMatches,
} from "./access.ts";

export async function nzApiDemoAccessGranted(): Promise<boolean> {
  const store = await cookies();
  return nzApiDemoAccessCookieMatches(
    store.get(NZ_API_DEMO_ACCESS_COOKIE)?.value,
  );
}

export async function assertAcademyNzApiDemoAdmission(
  providerSlug: string,
  courseSlug?: string,
): Promise<Response | null> {
  return academyNzApiDemoAdmissionError(
    providerSlug,
    courseSlug,
    await nzApiDemoAccessGranted(),
  );
}
