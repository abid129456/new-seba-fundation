import { PublicList } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {PageIntro} from "@/i18n/language";
import {pageMetadata} from "@/app/seo";
export const metadata=pageMetadata("/programs","Community Programs","Explore community-led programs from Seba Foundation.");
export const dynamic="force-dynamic";
export default function ProgramsPage(){return <SiteShell><main className="ngo-page"><PageIntro page="programs"/><PublicList kind="programs"/></main></SiteShell>}
