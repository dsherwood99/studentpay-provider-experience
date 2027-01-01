import Image from "next/image";
import Link from "next/link";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_COURSES_PATH,
  ACADEMY_NZ_CHECKOUT_PATH,
} from "@/lib/academy-markets";

export function AcademyAustraliaFooter() {
  return (
    <footer className="platform-footer">
      <div className="page-shell platform-footer__grid">
        <div className="platform-footer__brand">
          <Link
            href="/"
            className="platform-footer__logo"
            aria-label="Academy Australia home"
          >
            <Image
              src="/providers/academy-australia/academy-australia-logo.png"
              alt="Academy Australia"
              width={200}
              height={65}
              className="platform-footer__logo-image"
              priority={false}
            />
          </Link>

          <p>
            Academy Australia demonstrates an Australian weekly plan and a New
            Zealand weekly plan on the same site.
          </p>
        </div>

        <div className="platform-footer__links">
          <div>
            <p className="platform-footer__heading">Markets</p>
            <Link href={ACADEMY_AU_PLAN_PATH}>Australia</Link>
            <Link href={ACADEMY_NZ_CHECKOUT_PATH}>New Zealand</Link>
            <Link href={ACADEMY_COURSES_PATH}>Courses</Link>
          </div>

          <div>
            <p className="platform-footer__heading">Contact</p>
            <a href="mailto:enrolments@academyaustralia.com">
              enrolments@academyaustralia.com
            </a>
          </div>
        </div>
      </div>

      <div className="page-shell platform-footer__bottom">
        <span>© {new Date().getFullYear()} Academy Australia</span>
        <span>Australia and New Zealand payment plans</span>
      </div>
    </footer>
  );
}
