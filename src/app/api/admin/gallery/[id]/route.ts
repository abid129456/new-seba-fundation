import {galleryItem} from "@/server/services/admin-media.handlers";
export const runtime="nodejs";
type C={params:Promise<{id:string}>};
export async function PATCH(r:Request,c:C){return galleryItem(r,(await c.params).id)}
export async function DELETE(r:Request,c:C){return galleryItem(r,(await c.params).id)}
