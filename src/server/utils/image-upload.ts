const MAX_IMAGE_BYTES=5*1024*1024;
const MIME_TYPES=new Set(["image/jpeg","image/png","image/webp","image/gif"]);

export async function validateImageFile(file:File){
  if(!MIME_TYPES.has(file.type)||file.size===0||file.size>MAX_IMAGE_BYTES)return false;
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(file.type==="image/jpeg")return bytes.length>=3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
  if(file.type==="image/png")return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((byte,index)=>bytes[index]===byte);
  if(file.type==="image/gif")return bytes.length>=6&&String.fromCharCode(...bytes.slice(0,6)).match(/^GIF8[79]a$/)!==null;
  return bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
}

export function isCloudinaryImageUrl(value:string,cloudName:string){
  try{const url=new URL(value);return url.protocol==="https:"&&url.hostname==="res.cloudinary.com"&&url.pathname.startsWith(`/${cloudName}/image/upload/`)}catch{return false}
}
