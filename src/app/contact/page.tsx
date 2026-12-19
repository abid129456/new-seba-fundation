import { NgoForm } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {PageIntro} from "@/i18n/language";
import {pageMetadata} from "@/app/seo";
export const metadata=pageMetadata("/contact","Contact Seba Foundation","Get in touch with the Seba Foundation team.");
export const dynamic="force-dynamic";
export default function ContactPage(){return <SiteShell><main className="ngo-page"><PageIntro page="contact"/><section className="ngo-form-wrap"><NgoForm kind="contact"/></section></main></SiteShell>}
