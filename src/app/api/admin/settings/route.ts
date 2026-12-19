import {foundationSettings} from "@/server/services/admin-media.handlers";
export const runtime="nodejs";
export const GET=(r:Request)=>foundationSettings(r);
export const PUT=(r:Request)=>foundationSettings(r);
