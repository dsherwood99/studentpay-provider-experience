import Link from "next/link";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_NZ_CHECKOUT_PATH,
} from "@/lib/academy-markets";

export function SampleCourseNotice() {
  return (
    <p className="au-plan-notice" role="note">
      <strong>Sample course page.</strong> This page shows how a course can be
      presented. The Australian payment plan is{" "}
      <Link href={ACADEMY_AU_PLAN_PATH}>Bridal Freelancer Bundle</Link>, and the
      New Zealand plan is{" "}
      <Link href={ACADEMY_NZ_CHECKOUT_PATH}>Makeup Artistry</Link>.
    </p>
  );
}
