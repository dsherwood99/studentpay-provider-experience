// Header for the Academy Australia site: Australia and New Zealand.
import Image from "next/image";
import Link from "next/link";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_COURSES_PATH,
  ACADEMY_NZ_CHECKOUT_PATH,
} from "@/lib/academy-markets";

export function AcademyAustraliaHeader() {
  return (
    <header className="platform-header">
      <div className="page-shell platform-header__inner">
        <Link
          href="/"
          className="platform-brand"
          aria-label="Academy Australia home"
        >
          <Image
            src="/providers/academy-australia/academy-australia-logo.png"
            alt="Academy Australia"
            width={240}
            height={78}
            className="platform-brand__logo"
            priority
          />
        </Link>

        <nav className="platform-nav" aria-label="Main navigation">
          <Link href={ACADEMY_COURSES_PATH}>Courses</Link>
          <Link href={ACADEMY_AU_PLAN_PATH} className="platform-nav__enrol">
            Australia
          </Link>
          <Link href={ACADEMY_NZ_CHECKOUT_PATH} className="platform-nav__enrol">
            New Zealand
          </Link>
        </nav>

        <a
          href="mailto:enrolments@academyaustralia.com"
          className="platform-header__phone"
        >
          enrolments@academyaustralia.com
        </a>
      </div>
    </header>
  );
}
