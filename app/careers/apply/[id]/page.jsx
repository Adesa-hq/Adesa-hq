import PublicCareers from "@/components/careers/PublicCareers";
export const metadata = {
  title: "Vacancy · ADESA Careers",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function ApplyPage({ params }) {
  const { id } = await params;
  const sites={ENERGY:'ADESA Energy',MEDIA:'ADESA Media',SERVICES:'ADESA Solutions',DISTRIBUTION:'ADESA Distribution',SOLUTIONS:'ADESA Solutions'};
  return <PublicCareers vacancyId={id} applicationsEnabled={process.env.RECRUITMENT_APPLICATIONS_ENABLED === "true"} subsidiary={sites[process.env.RECRUITMENT_SITE]||''} />;
}
