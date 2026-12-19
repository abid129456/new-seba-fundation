import { PublicDetail } from "@/components/ngo-public"; import { SiteShell } from "@/components/site-shell";import {prisma} from "@/lib/prisma";import {pageMetadata} from "@/app/seo";
type Props={params:Promise<{slug:string}>};
export const dynamic="force-dynamic";
export async function generateMetadata({params}:Props){const {slug}=await params;try{const item=await prisma.notice.findFirst({where:{slug,isPublished:true},select:{title:true,content:true}});if(item)return pageMetadata(`/notices/${encodeURIComponent(slug)}`,item.title,item.content.slice(0,180))}catch{}return pageMetadata(`/notices/${encodeURIComponent(slug)}`,"Seba Foundation Notice","An update from Seba Foundation.")}
export default async function Page({params}:Props){return <SiteShell><PublicDetail kind="notices" slug={(await params).slug}/></SiteShell>}
