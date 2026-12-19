import {getAdminReport,reportsCsv} from "./reports.service";
import {reportRangeSchema} from "../validations/reports";
import {requireAdmin} from "../middleware/auth";
import {AuthError,errorResponse} from "../utils/http-error";
import type {AuthService} from "./auth.service";
type Guard=(request:Request)=>Promise<unknown>;
export function createReportExportHandler(loadReport=getAdminReport,guard:Guard=(request)=>requireAdmin(request)){return async(request:Request)=>{try{await guard(request);const url=new URL(request.url),parsed=reportRangeSchema.safeParse({from:url.searchParams.get("from"),to:url.searchParams.get("to")});if(!parsed.success)throw new AuthError(parsed.error.issues[0]?.message||"Invalid report range",400,"VALIDATION_ERROR");const report=await loadReport(parsed.data),csv=reportsCsv(report);return new Response(`\uFEFF${csv}`,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="seba-report-${parsed.data.from}-to-${parsed.data.to}.csv"`,"Cache-Control":"private, no-store"}})}catch(error){return errorResponse(error)}}}
export function reportAdminGuard(service?:AuthService):Guard{return request=>requireAdmin(request,service)}
