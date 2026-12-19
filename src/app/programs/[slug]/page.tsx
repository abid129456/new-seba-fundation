import { PublicDetail } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {prisma} from "@/lib/prisma";import {pageMetadata} from "@/app/seo";
type Props={params:Promise<{slug:string}>};
export const dynamic="force-dynamic";
export async function generateMetadata({params}:Props){const {slug}=await params;try{const item=await prisma.program.findFirst({where:{slug,status:"PUBLISHED"},select:{title:true,shortDescription:true}});if(item)return pageMetadata(`/programs/${encodeURIComponent(slug)}`,item.title,item.shortDescription)}catch{}return pageMetadata(`/programs/${encodeURIComponent(slug)}`,"Community Program","A Seba Foundation community program.")}
export default async function Page({params}:Props){return <SiteShell><PublicDetail kind="programs" slug={(await params).slug}/></SiteShell>}
