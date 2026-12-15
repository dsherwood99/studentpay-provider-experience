import Link from "next/link";
import { listHostedAuCourses } from "@/lib/au-enrolment/academy-course-list";

export const metadata = {
  title: "Courses | Online Learning Institute",
  robots: { index: false, follow: false },
};

export default async function OliAustraliaCoursesPage() {
  const listed = await listHostedAuCourses({ reviewProvider: "OLI" });
  if (listed.status !== "ready" || listed.providerCode !== "OLI") {
    return (
      <main>
        <h1>Online Learning Institute</h1>
        <p>
          This address is not a verified OLI Australia hostname, so no course is offered and nothing can be submitted.
        </p>
        <p>
          The weekly-plan catalogue is ready to appear on enrol.onlinelearninginstitute.com.au once that hostname is added to the OLI provider configuration.
        </p>
      </main>
    );
  }

  return (
    <main>
      <h1>{listed.providerName}</h1>
      <p>Choose a course. A weekly plan can be reviewed here. Signing stays closed until the provider terms are approved.</p>
      <p><Link href="/enrol/oli-au/terms">Frozen OLI full terms</Link></p>
      <ul>
        {listed.courses.map((course) => (
          <li key={course.slug}>
            <Link href={course.checkoutPath || `/enrol/oli-au/${course.slug}`}>{course.title}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
