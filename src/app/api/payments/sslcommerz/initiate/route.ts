import {createSslCommerzHandlers} from "@/server/services/sslcommerz.handlers";
export const runtime="nodejs";
export const POST=createSslCommerzHandlers().initiate;
