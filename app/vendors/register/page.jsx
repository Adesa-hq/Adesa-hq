import VendorForm from "@/components/vendor/VendorForm";
export const metadata = {
  title: "Vendor Acquisition | ADESA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page() {
  return <VendorForm site={process.env.VENDOR_SITE || "HOLDINGS"} />;
}
