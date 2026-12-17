import { AcademyLiveCheckout } from "@/components/academy/AcademyLiveCheckout";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const title = courseSlug.replace(/-/g, " ");
  return {
    title: `${title} | Academy Australia`,
    robots: { index: false, follow: false },
  };
}

export default async function AcademyAustralianCoursePage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  return <AcademyLiveCheckout courseSlug={courseSlug} />;
}
