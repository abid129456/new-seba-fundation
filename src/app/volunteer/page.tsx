import { NgoForm } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {PageIntro} from "@/i18n/language";
import {pageMetadata} from "@/app/seo";
export const metadata=pageMetadata("/volunteer","Volunteer with Seba Foundation","Share your skills and time as a Seba Foundation volunteer.");
export const dynamic="force-dynamic";
export default function VolunteerPage(){return <SiteShell><main className="ngo-page"><PageIntro page="volunteer"/><section className="ngo-form-wrap"><NgoForm kind="volunteer"/></section></main></SiteShell>}
