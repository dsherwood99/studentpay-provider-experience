import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { dedicatedProductionHomePath } from "@/lib/provider-experience/host-isolation";

const ACADEMY_HOSTS = new Set([
  "www.academyaustralia.com",
  "academyaustralia.com",
  "enrol.academyaustralia.com",
]);

const OLI_ORIGIN = "https://enrol.onlinelearninginstitute.com.au";

function connectedHost(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-host") || "";
  const candidate = forwarded.split(",").map((part) => part.trim()).filter(Boolean).at(-1)
    || request.headers.get("host")
    || "";
  return candidate.toLowerCase().replace(/:\d+$/, "");
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const oliPath = path === "/enrol/oli-au" || path.startsWith("/enrol/oli-au/");
  if (ACADEMY_HOSTS.has(connectedHost(request)) && oliPath) {
    const target = new URL(`${path}${request.nextUrl.search}`, OLI_ORIGIN);
    return NextResponse.redirect(target, 307);
  }

  const homePath = dedicatedProductionHomePath();

  if (!homePath) {
    return NextResponse.next();
  }

  if (path === "/") {
    const url = request.nextUrl.clone();
    url.pathname = homePath;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/enrol/oli-au", "/enrol/oli-au/:path*"],
};
