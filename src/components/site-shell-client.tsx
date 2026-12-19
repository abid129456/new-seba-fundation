"use client";
import {createContext,useContext} from "react";
import {ArrowUpRight,HeartHandshake} from "lucide-react";
import {Navigation} from "@/components/navigation";
import {useLanguage} from "@/i18n/language";
import {PublicBrandContacts} from "@/components/public-brand-contacts";
import {ScrollHeader} from "@/components/scroll-header";

import type {PublicBrand} from "@/server/services/public-brand";
const BrandContext=createContext<PublicBrand>({foundationName:"Seba Foundation",logoUrl:"",shortDescription:"Small acts of care can change everything.",missionStatement:"",contactEmail:"",phone:"",address:"",facebookUrl:"",instagramUrl:"",youtubeUrl:"",websiteUrl:""});
export const usePublicBrand=()=>useContext(BrandContext);
export function SiteShellClient({children,brand}:{children:React.ReactNode;brand:PublicBrand}){
 const {t}=useLanguage();const name=brand.foundationName.trim()||"Seba Foundation",description=brand.shortDescription.trim()||t("footerCare");
 return <BrandContext.Provider value={brand}><ScrollHeader><a className="brand" href="/" aria-label={`${name} home`}>{brand.logoUrl?<img className="brand-logo" src={brand.logoUrl} alt=""/>:<span className="brand-mark"><HeartHandshake size={21}/></span>}<span>{name}<small>FOUNDATION</small></span></a><Navigation/></ScrollHeader>{children}<footer className="ngo-site-footer"><div><a className="brand" href="/">{name}</a><p>{description}</p>{brand.missionStatement&&<p>{brand.missionStatement}</p>}<PublicBrandContacts brand={brand} label={t("contact")}/></div><nav aria-label={t("contact")}>{[["programs","/programs"],["events","/events"],["gallery","/gallery"],["notices","/notices"],["volunteer","/volunteer"],["contact","/contact"]].map(([key,href])=><a key={href} href={href}>{t(key)}</a>)}</nav><a className="button button-dark" href="/donate">{t("giveCare")} <ArrowUpRight size={15}/></a></footer></BrandContext.Provider>
}
