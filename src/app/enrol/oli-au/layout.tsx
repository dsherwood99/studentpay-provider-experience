import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Online Learning Institute",
    template: "%s",
  },
  robots: { index: false, follow: false },
};

export default function OliAustraliaLayout({ children }: { children: ReactNode }) {
  return children;
}
