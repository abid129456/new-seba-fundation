import type {MetadataRoute} from "next";
import {prisma} from "@/lib/prisma";

// Query the database at request time so local/preview builds never snapshot
// content from a possibly remote or production MongoDB database.
export const dynamic = "force-dynamic";

const origin=(process.env.NEXT_PUBLIC_APP_URL||"http://localhost:3000").replace(/\/$/,"");
const publicPages=["/","/about","/programs","/events","/gallery","/volunteer","/notices","/donate","/contact"];
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const entries:MetadataRoute.Sitemap=publicPages.map(path=>({url:`${origin}${path}`,changeFrequency:path==="/"?"weekly":"monthly",priority:path==="/"?1:0.7}));
 try{
  const [programs,events,notices]=await Promise.all([
   prisma.program.findMany({where:{status:"PUBLISHED"},select:{slug:true,updatedAt:true}}),
   prisma.event.findMany({where:{status:"PUBLISHED"},select:{slug:true,updatedAt:true}}),
   prisma.notice.findMany({where:{isPublished:true,OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]},select:{slug:true,updatedAt:true}}),
  ]);
  entries.push(...programs.map(item=>({url:`${origin}/programs/${encodeURIComponent(item.slug)}`,lastModified:item.updatedAt,changeFrequency:"monthly" as const,priority:0.6})),...events.map(item=>({url:`${origin}/events/${encodeURIComponent(item.slug)}`,lastModified:item.updatedAt,changeFrequency:"monthly" as const,priority:0.6})),...notices.map(item=>({url:`${origin}/notices/${encodeURIComponent(item.slug)}`,lastModified:item.updatedAt,changeFrequency:"monthly" as const,priority:0.5})));
 }catch{/* Keep a useful static sitemap during a database outage. */}
 return entries;
}
