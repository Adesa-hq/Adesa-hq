import { notFound } from "next/navigation";
import VendorForm from "@/components/vendor/VendorForm";
export const metadata = {
  title: "Vendor Acquisition | ADESA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function Page({ params }) {
  const { site } = await params;
  const code = site.toUpperCase();
  if (
    !["HOLDINGS", "ENERGY", "MEDIA", "SERVICES", "DISTRIBUTION"].includes(
      code,
    ) ||
    (process.env.VENDOR_SITE &&
      process.env.VENDOR_SITE !== "HOLDINGS" &&
      process.env.VENDOR_SITE !== code)
  )
    notFound();
  return <VendorForm site={code} />;
}
