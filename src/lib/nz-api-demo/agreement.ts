import { fetchNzApiPublicCourse } from "../nz-enrolment/api-catalogue-overlay.ts";
import { parseHostedProviderStudentAgreement } from "../nz-enrolment/hosted-agreement.ts";
import type { HostedProviderStudentAgreement } from "../nz-enrolment/hosted-agreement.ts";
import {
  nzApiDemoApiBaseUrl,
  nzApiDemoApiKey,
  nzApiDemoProviderCode,
} from "./access.ts";
import { NZ_API_DEMO_COURSE_CODE, NZ_API_DEMO_COURSE_SLUG } from "./course.ts";

export async function loadNzApiDemoAgreement(): Promise<HostedProviderStudentAgreement | null> {
  const apiBaseUrl = nzApiDemoApiBaseUrl();
  const apiKey = nzApiDemoApiKey();
  if (!apiBaseUrl || !apiKey) {
    return null;
  }

  const result = await fetchNzApiPublicCourse({
    apiBaseUrl,
    apiKey,
    providerCode: nzApiDemoProviderCode(),
    courseCode: NZ_API_DEMO_COURSE_CODE,
    slug: NZ_API_DEMO_COURSE_SLUG,
  });
  if (!result.ok) {
    return null;
  }
  return parseHostedProviderStudentAgreement(result.course.provider_student_agreement);
}
