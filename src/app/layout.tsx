import type { Metadata } from "next";
import "./globals.css";
import "./ngo.css";
import "./admin/admin.css";
import {LanguageProvider} from "@/i18n/language";
import {PublicMotion} from "@/components/public-motion";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL||"http://localhost:3000"),
  title: {default:"Seba Foundation — A little care changes everything",template:"%s | Seba Foundation"},
  description: "Building a kinder, more hopeful Bangladesh through community-led care, education, and opportunity.",
  icons: { icon: "/favicon.svg" },
  openGraph:{type:"website",siteName:"Seba Foundation",title:"Seba Foundation — A little care changes everything",description:"Building a kinder, more hopeful Bangladesh through community-led care, education, and opportunity.",url:"/"},
  twitter:{card:"summary",title:"Seba Foundation — A little care changes everything",description:"Community-led care, education, and opportunity across Bangladesh."},
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LanguageProvider><PublicMotion/>{children}</LanguageProvider></body></html>;
}
