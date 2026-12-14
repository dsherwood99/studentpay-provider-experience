import { notFound, redirect } from "next/navigation";
import { AuCatalogueCourseCard } from "@/components/courses/AuCatalogueCourseCard";
import { listHostedAuCourses } from "@/lib/au-enrolment/academy-course-list";

export const metadata = {
  title: "Courses",
  robots: { index: false, follow: false },
};

export default async function HostedCoursesPage() {
  const hosted = await listHostedAuCourses();
  if (hosted.status === "closed" || hosted.status === "unavailable") notFound();
  if (hosted.providerCode === "ACADEMYAU") {
    redirect("/providers/academy-australia/courses");
  }

  return (
    <div className="course-catalogue-page" data-shared-au-checkout="">
      <section className="course-catalogue-hero">
        <div className="page-shell">
          <p className="provider-eyebrow">Course catalogue</p>
          <h1>{hosted.providerName}</h1>
          <p>Explore current {hosted.providerName} courses and payment plans.</p>
        </div>
      </section>
      <section className="course-catalogue-content">
        <div className="page-shell">
          <div className="course-catalogue-toolbar">
            <div>
              <strong>{hosted.courses.length} {hosted.courses.length === 1 ? "course" : "courses"}</strong>
              <span>Prices are the current {hosted.providerName} payment plans.</span>
            </div>
          </div>
          <div className="course-grid">
            {hosted.courses.map((course) => (
              <AuCatalogueCourseCard key={course.code} course={course} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
