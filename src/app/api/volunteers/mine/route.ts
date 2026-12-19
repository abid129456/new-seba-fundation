import { createNgoHandlers } from "@/server/services/ngo.handlers"; export const runtime="nodejs"; export const GET=(r:Request)=>createNgoHandlers().myApplications(r);
