import React from "react";
import type {PublicBrand} from "@/server/services/public-brand";

export function PublicBrandContacts({brand,label="Contact"}:{brand:PublicBrand;label?:string}){
 const socials:[[string,string]|null,[string,string]|null,[string,string]|null]=[["Facebook",brand.facebookUrl],["Instagram",brand.instagramUrl],["YouTube",brand.youtubeUrl]];
 return <section className="public-brand-contacts" aria-label={label}>{brand.contactEmail&&<p><a href={`mailto:${brand.contactEmail}`}>{brand.contactEmail}</a></p>}{brand.phone&&<p><a href={`tel:${brand.phone}`}>{brand.phone}</a></p>}{brand.address&&<p>{brand.address}</p>}{brand.websiteUrl&&<p><a href={brand.websiteUrl} rel="noreferrer">{brand.websiteUrl}</a></p>}<nav aria-label={`${label} social links`}>{socials.filter((item):item is [string,string]=>Boolean(item?.[1])).map(([name,url])=><a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}</nav></section>
}
