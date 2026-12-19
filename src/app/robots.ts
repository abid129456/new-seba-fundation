import type {MetadataRoute} from "next";
const origin=(process.env.NEXT_PUBLIC_APP_URL||"http://localhost:3000").replace(/\/$/,"");
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:"*",allow:"/",disallow:["/admin/","/api/","/profile/","/account/","/reset-password"]},sitemap:`${origin}/sitemap.xml`,host:origin}}
