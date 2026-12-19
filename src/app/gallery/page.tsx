import {prisma} from "@/lib/prisma";
import {SiteShell} from "@/components/site-shell";
import {PageIntro} from "@/i18n/language";
import {pageMetadata} from "@/app/seo";

export const dynamic="force-dynamic";
export const metadata=pageMetadata("/gallery","Gallery","Moments from Seba Foundation's community work.");
export default async function GalleryPage(){
 let images;
 try{images=await prisma.galleryAsset.findMany({orderBy:{createdAt:"desc"},select:{id:true,url:true,filename:true,title:true,caption:true,altText:true,createdAt:true}})}catch{return <SiteShell><main className="ngo-page public-gallery"><section className="ngo-empty" role="alert"><h1>Gallery is temporarily unavailable</h1><p>Please try again later.</p></section></main></SiteShell>}
 return <SiteShell><main className="ngo-page public-gallery"><PageIntro page="gallery"/>{images.length===0?<section className="ngo-empty"><h2>Gallery coming soon</h2><p>There are no published images to show yet.</p></section>:<section className="public-gallery-grid" aria-label="Seba Foundation gallery">{images.map(image=><figure className="public-gallery-card" key={image.id}><img src={image.url} alt={image.altText||image.title||image.filename} loading="lazy"/><figcaption>{image.title&&<h2>{image.title}</h2>}{image.caption&&<p>{image.caption}</p>}</figcaption></figure>)}</section>}</main></SiteShell>
}
