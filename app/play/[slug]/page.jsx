import Campaign from "@/components/campaign/Campaign";
export const metadata = {
  title: "Play, Connect & Win! | ADESA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function CampaignPage({ params }) {
  const { slug } = await params;
  return <Campaign slug={slug} />;
}
