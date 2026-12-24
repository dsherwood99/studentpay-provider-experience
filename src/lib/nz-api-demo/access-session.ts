import { academyNzApiDemoAdmissionError } from "./access.ts";

export async function assertAcademyNzApiDemoAdmission(
  providerSlug: string,
  courseSlug?: string,
): Promise<Response | null> {
  return academyNzApiDemoAdmissionError(providerSlug, courseSlug);
}
