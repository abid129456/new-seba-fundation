import { PublicList } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {PageIntro} from "@/i18n/language";
import {pageMetadata} from "@/app/seo";
export const metadata=pageMetadata("/events","Events","Join Seba Foundation events and community gatherings.");
export const dynamic="force-dynamic";
export default function EventsPage(){return <SiteShell><main className="ngo-page"><PageIntro page="events"/><PublicList kind="events"/></main></SiteShell>}
