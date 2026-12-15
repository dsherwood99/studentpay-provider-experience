import { AcademyLiveCheckout } from "@/components/academy/AcademyLiveCheckout";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const title = courseSlug.replace(/-/g, " ");
  return {
    title: { absolute: `${title} | Online Learning Institute` },
    robots: { index: false, follow: false },
  };
}

export default async function OliAustraliaCoursePage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  return <AcademyLiveCheckout courseSlug={courseSlug} expectedSegment="oli-au" />;
}
