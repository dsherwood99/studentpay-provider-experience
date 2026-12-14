import { AcademyLiveCheckout } from "@/components/academy/AcademyLiveCheckout";

export const metadata = {
  title: "Makeup Artistry Demo | Academy Australia",
  robots: { index: false, follow: false },
};

export default function MakeupArtistryDemoPage() {
  return <AcademyLiveCheckout courseSlug="makeup-artistry-demo" />;
}
