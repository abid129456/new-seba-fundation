import { InfoPage } from "@/components/info-page";
import {pageMetadata} from "@/app/seo";
import {getPublicBrand} from "@/server/services/public-brand";

export const metadata=pageMetadata("/about","About Seba Foundation","Learn about Seba Foundation's community-led care, dignity, and opportunity across Bangladesh.");
export const dynamic="force-dynamic";

export default async function AboutPage() {
  const brand=await getPublicBrand();
  return <InfoPage brand={brand} eyebrow="Who we are" title="A little care can change everything." body="Seba means service. Seba Foundation is being built around community-led care, dignity, and opportunity across Bangladesh." actionLabel="Explore our approach" actionHref="/programs" />;
}
