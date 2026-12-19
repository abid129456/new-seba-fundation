import {galleryCollection} from "@/server/services/admin-media.handlers";
export const runtime="nodejs";
export const GET=(r:Request)=>galleryCollection(r);
export const POST=(r:Request)=>galleryCollection(r);
