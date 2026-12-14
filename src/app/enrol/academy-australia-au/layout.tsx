import type { Metadata } from "next";
import type { ReactNode } from "react";

const icon = "/providers/academy-australia/favicon.png";

export const metadata: Metadata = {
  icons: {
    icon: [{ url: icon, type: "image/png" }],
    shortcut: icon,
    apple: icon,
  },
};

export default function AcademyAustraliaEnrolLayout({ children }: { children: ReactNode }) {
  return children;
}
