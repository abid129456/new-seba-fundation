import { createNgoHandlers } from "@/server/services/ngo.handlers"; export const runtime="nodejs"; export const POST=(r:Request)=>createNgoHandlers().submitContact(r);
