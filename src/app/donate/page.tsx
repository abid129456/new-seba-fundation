import { NgoForm } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {PageIntro} from "@/i18n/language";
import {pageMetadata} from "@/app/seo";
export const metadata=pageMetadata("/donate","Donate","Support Seba Foundation's community programs with a contribution.");
export const dynamic="force-dynamic";
export default function DonatePage(){return <SiteShell><main className="ngo-page"><PageIntro page="donate"/><section className="ngo-form-wrap"><NgoForm kind="donation"/></section></main></SiteShell>}
