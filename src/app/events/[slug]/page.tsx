import { PublicDetail } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {prisma} from "@/lib/prisma";import {pageMetadata} from "@/app/seo";
type Props={params:Promise<{slug:string}>};
export const dynamic="force-dynamic";
export async function generateMetadata({params}:Props){const {slug}=await params;try{const item=await prisma.event.findFirst({where:{slug,status:"PUBLISHED"},select:{title:true,description:true}});if(item)return pageMetadata(`/events/${encodeURIComponent(slug)}`,item.title,item.description.slice(0,180))}catch{}return pageMetadata(`/events/${encodeURIComponent(slug)}`,"Community Event","A Seba Foundation community event.")}
export default async function Page({params}:Props){return <SiteShell><PublicDetail kind="events" slug={(await params).slug}/></SiteShell>}
