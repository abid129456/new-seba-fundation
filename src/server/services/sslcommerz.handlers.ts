import { AuthError, errorResponse, readJson } from "../utils/http-error";
import { rateLimitResponse, sameOriginFailure } from "../utils/request-security";
import { sslCommerzDonationSchema } from "../validations/ngo";
import { sslCommerzCallbackSchema } from "../validations/ngo";
import { SslCommerzService } from "./sslcommerz.service";

const safe=(error:unknown)=>errorResponse(error);
async function formValues(request:Request){
  const form=await request.formData(),parsed=sslCommerzCallbackSchema.safeParse({transactionId:String(form.get("tran_id")||""),validationId:String(form.get("val_id")||"")});
  if(!parsed.success)throw new AuthError("Invalid payment notification",400,"INVALID_PAYMENT_NOTIFICATION");return parsed.data;
}
function redirect(request:Request,id:string|undefined,result:string){
  const url=new URL(id?`/donate/success?id=${encodeURIComponent(id)}`:"/donate",request.url);url.searchParams.set("payment",result);return Response.redirect(url,303);
}
export function createSslCommerzHandlers(service=new SslCommerzService()){
  const initiate=async(request:Request)=>{
    const originError=sameOriginFailure(request);if(originError)return originError;
    const limited=rateLimitResponse(request,"sslcommerz-initiate",{limit:8,windowMs:15*60_000});if(limited)return limited;
    try{const body=await readJson(request),parsed=sslCommerzDonationSchema.safeParse(body);if(!parsed.success)throw new AuthError(parsed.error.issues[0]?.message||"Invalid donation details",400,"VALIDATION_ERROR");const result=await service.initiate(parsed.data);return Response.json(result,{status:201,headers:{"Cache-Control":"no-store"}})}catch(error){return safe(error)}
  };
  const callback=(fallback:"pending"|"failed"|"cancelled")=>async(request:Request)=>{
    try{
      const {transactionId,validationId}=await formValues(request);
      if(!transactionId)return redirect(request,undefined,fallback==="pending"?"unverified":fallback);
      const id=await service.getDonationId(transactionId);if(!id)return redirect(request,undefined,"unverified");
      if(!validationId)return redirect(request,id,fallback);
      try{const result=await service.validate(validationId,transactionId);return redirect(request,id,result.status.toLowerCase())}catch{return redirect(request,id,"unverified")}
    }catch{return redirect(request,undefined,fallback==="pending"?"unverified":fallback)}
  };
  const ipn=async(request:Request)=>{
    try{const {transactionId,validationId}=await formValues(request);if(!transactionId||!validationId)throw new AuthError("Missing payment validation data",400,"PAYMENT_DATA_REQUIRED");const result=await service.validate(validationId,transactionId);return Response.json({received:true,status:result.status},{headers:{"Cache-Control":"no-store"}})}catch(error){return safe(error)}
  };
  return {initiate,success:callback("pending"),fail:callback("failed"),cancel:callback("cancelled"),ipn};
}
