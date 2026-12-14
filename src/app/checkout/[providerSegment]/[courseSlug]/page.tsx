import { notFound } from "next/navigation";
import { AcademyLiveCheckout } from "@/components/academy/AcademyLiveCheckout";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ providerSegment: string; courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  return {
    title: courseSlug.replace(/-/g, " "),
    robots: { index: false, follow: false },
  };
}

export default async function HostedCheckoutPage({
  params,
}: {
  params: Promise<{ providerSegment: string; courseSlug: string }>;
}) {
  const { providerSegment, courseSlug } = await params;
  if (!/^[a-z0-9-]{3,40}$/.test(providerSegment) || !/^[a-z0-9-]{3,80}$/.test(courseSlug)) {
    notFound();
  }
  return <AcademyLiveCheckout courseSlug={courseSlug} expectedSegment={providerSegment} />;
}
