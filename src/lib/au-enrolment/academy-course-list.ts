import type { CatalogueCourseView } from "@/types/catalogue";
import { toAcademyCatalogueView } from "@/lib/au-enrolment/academy-catalogue-path";
import { configuredDeploymentProviderCode } from "@/lib/provider-experience/provider-bindings";

export type AcademyCourseList =
  | { status: "skipped" }
  | { status: "unavailable" }
  | { status: "ready"; courses: CatalogueCourseView[] };

function enrolmentApi() {
  const url = (process.env.AU_ENROLMENT_API_URL || "").trim().replace(/\/$/, "");
  const key = (process.env.AU_ENROLMENT_API_KEY || "").trim();
  let host = "";

  try {
    host = new URL(url).host.toLowerCase();
  } catch {
    host = "";
  }

  if (process.env.AU_ENROLMENT_ENABLED !== "true" || host !== "api.studentpay.com.au" || !key) {
    return null;
  }

  return { url, key };
}

export async function listAcademyAuCourses(): Promise<AcademyCourseList> {
  if (configuredDeploymentProviderCode() !== "ACADEMYAU") {
    return { status: "skipped" };
  }

  const api = enrolmentApi();

  if (!api) {
    return { status: "unavailable" };
  }

  try {
    const response = await fetch(`${api.url}/api/au/academy-catalogue`, {
      headers: {
        authorization: `Bearer ${api.key}`,
        accept: "application/json",
      },
      cache: "no-store",
    });
    const body = await response.json();

    if (!response.ok || !Array.isArray(body?.courses)) {
      return { status: "unavailable" };
    }

    const courses = body.courses
      .map((course: Parameters<typeof toAcademyCatalogueView>[0]) => toAcademyCatalogueView(course))
      .filter((course: CatalogueCourseView | null): course is CatalogueCourseView => course !== null);

    return { status: "ready", courses };
  } catch {
    return { status: "unavailable" };
  }
}
