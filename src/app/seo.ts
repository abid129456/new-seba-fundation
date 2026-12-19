import type {Metadata} from "next";

export function pageMetadata(path:string,title:string,description:string):Metadata{
 const url=path;
 return {title,description,alternates:{canonical:url},openGraph:{type:"website",title,description,url},twitter:{card:"summary",title,description}};
}
