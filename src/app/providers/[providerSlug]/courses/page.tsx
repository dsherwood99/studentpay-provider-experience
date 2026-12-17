import Link from "next/link";
import { notFound } from "next/navigation";
import { AuDemoNotice } from "@/components/au-enrolment/AuDemoNotice";
import { HostedCatalogueGroups } from "@/components/courses/HostedCatalogueGroups";
import { CatalogueCourseCard } from "@/components/courses/CatalogueCourseCard";
import { CatalogueUnavailable } from "@/components/courses/CatalogueUnavailable";
import { CourseCard } from "@/components/courses/CourseCard";
import { ProviderIdentity } from "@/components/providers/ProviderIdentity";
import { getCoursesByProvider } from "@/config/courses";
import { getProviderBySlug } from "@/config/providers";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_NZ_CHECKOUT_PATH,
} from "@/lib/academy-markets";
import { publicAcademyCheckoutHref } from "@/lib/au-enrolment/academy-catalogue-path";
import { checkoutRequestHost, listHostedAuCourses } from "@/lib/au-enrolment/academy-course-list";
import { isCatalogueProvider } from "@/lib/provider-experience/catalogue";
import { listCatalogueCourses } from "@/lib/provider-experience/catalogue-server";
import { isProviderSlugBlockedByDeployment } from "@/lib/provider-experience/provider-bindings";

type CourseCataloguePageProps = {
  params: Promise<{
    providerSlug: string;
  }>;
};

export default async function CourseCataloguePage({
  params,
}: CourseCataloguePageProps) {
  const { providerSlug } = await params;

  if (isProviderSlugBlockedByDeployment(providerSlug)) {
    notFound();
  }

  const provider = getProviderBySlug(providerSlug);

  if (!provider) {
    notFound();
  }

  const catalogueMode = isCatalogueProvider(provider);
  const requestHost = provider.slug === "academy-australia" ? await checkoutRequestHost() : "";
  const academyList = provider.slug === "academy-australia"
    ? await listHostedAuCourses()
    : { status: "skipped" as const };

  if (academyList.status === "closed" || (academyList.status === "ready" && academyList.providerCode !== "ACADEMYAU")) {
    notFound();
  }

  if (academyList.status === "unavailable") {
    return (
      <CatalogueUnavailable provider={provider} code="catalogue_unavailable" />
    );
  }

  const catalogueLoad = catalogueMode
    ? await listCatalogueCourses(provider)
    : null;

  if (catalogueLoad?.status === "unavailable") {
    return (
      <CatalogueUnavailable provider={provider} code={catalogueLoad.code} />
    );
  }

  const catalogueCourses =
    catalogueLoad?.status === "ready" ? catalogueLoad.courses : [];
  const legacyCourses = catalogueMode
    ? []
    : getCoursesByProvider(provider.code);
  const academyCourses = academyList.status === "ready" ? academyList.courses : [];
  const academySalesforce = academyList.status === "ready";
  const academyMarkets = provider.slug === "academy-australia" && !catalogueMode && !academySalesforce;
  const courseCount = academySalesforce
    ? academyCourses.length
    : catalogueMode
      ? catalogueCourses.length
      : legacyCourses.length;

  return (
    <div className="course-catalogue-page">
      <section className="course-catalogue-hero">
        <div className="page-shell course-catalogue-hero__grid">
          <div>
            <Link
              href={`/providers/${provider.slug}`}
              className="provider-back-link"
            >
              ← {provider.name}
            </Link>

            <p className="provider-eyebrow">Course catalogue</p>

            <h1>Find the right course for your future.</h1>

            <p>
              {catalogueMode || academySalesforce
                ? `Explore current ${provider.name} courses and payment plans.`
                : academyMarkets
                  ? "Australia and New Zealand each have one payment plan. The other pages are sample course pages."
                  : "Explore flexible online courses across beauty, psychology, technology and animal care, with upfront and payment-plan options available."}
            </p>
          </div>

          <ProviderIdentity provider={provider} width={235} height={90} />
        </div>
      </section>

      <section className="course-catalogue-content course-catalogue-content--wide">
        <div className="page-shell">
          {academySalesforce ? (
            <div className="course-catalogue-toolbar">
              <div>
                <strong>
                  {courseCount} {courseCount === 1 ? "course" : "courses"}
                </strong>
                <span>Prices are the current {provider.name} payment plans.</span>
              </div>
            </div>
          ) : academyMarkets ? (
            <div className="au-plan-list">
              <article className="au-plan-card">
                <p className="au-plan-card__kicker">Australia</p>
                <h2>Bridal Freelancer Bundle</h2>
                <AuDemoNotice />
                <Link href={ACADEMY_AU_PLAN_PATH} className="provider-text-link">
                  Review the Australian plan
                  <span aria-hidden="true">→</span>
                </Link>
              </article>
              <article className="au-plan-card">
                <p className="au-plan-card__kicker">New Zealand</p>
                <h2>Makeup Artistry</h2>
                <p>
                  Weekly plan on this site. The first payment is a weekday
                  within 30 days, and the bank account is authorised before you
                  confirm. Pay in full is not offered.
                </p>
                <Link href={ACADEMY_NZ_CHECKOUT_PATH} className="provider-text-link">
                  Review the New Zealand plan
                  <span aria-hidden="true">→</span>
                </Link>
              </article>
            </div>
          ) : (
            <div className="course-catalogue-toolbar">
              <div>
                <strong>
                  {courseCount} {catalogueMode ? "courses" : "demo courses"}
                </strong>
                <span>
                  {catalogueMode
                    ? "Prices are loaded from the StudentPay catalogue."
                    : "More provider courses can be added through configuration."}
                </span>
              </div>
            </div>
          )}

          {academyMarkets ? (
            <h2 id="sample-courses">Sample course pages</h2>
          ) : null}

          {academySalesforce ? (
            <HostedCatalogueGroups
              courses={academyCourses.map((course) => ({
                ...course,
                checkoutPath: publicAcademyCheckoutHref(course.checkoutPath || "", requestHost),
              }))}
              categoryColour={academyList.status === "ready" ? academyList.categoryColour : ""}
            />
          ) : (
          <div className="course-grid">
            {catalogueMode
              ? catalogueCourses.map((course) => (
                  <CatalogueCourseCard
                    key={course.code}
                    course={course}
                    providerSlug={provider.slug}
                  />
                ))
              : legacyCourses.map((course) => (
                  <CourseCard
                    key={course.code}
                    course={course}
                    providerSlug={provider.slug}
                  />
                ))}
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
