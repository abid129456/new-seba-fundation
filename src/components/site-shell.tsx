import {SiteShellClient} from "@/components/site-shell-client";
import {getPublicBrand} from "@/server/services/public-brand";

export async function SiteShell({children}:{children:React.ReactNode}){
 const brand=await getPublicBrand();
 return <SiteShellClient brand={brand}>{children}</SiteShellClient>;
}
