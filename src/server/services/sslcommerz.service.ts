import { randomUUID } from "node:crypto";
import { env } from "../env";
import { AuthError } from "../utils/http-error";
import { NgoService } from "./ngo.service";
import { sslCommerzDonationSchema } from "../validations/ngo";
import { sendSebaEmail } from "./email.service";

type GatewayResult = {APIConnect?:string;status:string;val_id:string;tran_id:string;amount:string;currency:string;currency_type?:string;currency_amount?:string;value_a:string;risk_level?:string};
type Config = {storeId:string;password:string;live:boolean;appUrl:string};
const config=():Config=>{
  if(!env.SSLCOMMERZ_STORE_ID||!env.SSLCOMMERZ_STORE_PASSWORD)throw new AuthError("SSLCommerz is not configured",503,"PAYMENT_UNAVAILABLE");
  return {storeId:env.SSLCOMMERZ_STORE_ID,password:env.SSLCOMMERZ_STORE_PASSWORD,live:env.SSLCOMMERZ_IS_LIVE,appUrl:env.NEXT_PUBLIC_APP_URL};
};
const host=(live:boolean)=>live?"https://securepay.sslcommerz.com":"https://sandbox.sslcommerz.com";
const money=(value:string|number)=>Number(value).toFixed(2);
export async function sendVerifiedPaymentReceiptSafely(sender:typeof sendSebaEmail,to:string,subject:string,html:string):Promise<void>{try{await sender(to,subject,html)}catch{/* A notification failure never changes a verified payment. */}}

export class SslCommerzService {
  constructor(private donations=new NgoService(),private fetcher:typeof fetch=fetch,private settings=config){}
  async initiate(input:unknown,userId?:string){
    const parsed=sslCommerzDonationSchema.safeParse(input);if(!parsed.success)throw new AuthError(parsed.error.issues[0]?.message||"Invalid donation details",400,"VALIDATION_ERROR");
    const c=this.settings(),transactionId=`SEBA-${randomUUID()}`.toUpperCase();
    const donation=await this.donations.createDonation({...parsed.data,paymentMethod:"SSLCOMMERZ",paymentStatus:"INITIATED",transactionId},userId);
    const base=`${c.appUrl.replace(/\/$/,"")}/api/payments/sslcommerz`;
    const body=new URLSearchParams({store_id:c.storeId,store_passwd:c.password,total_amount:money(parsed.data.amount),currency:"BDT",tran_id:transactionId,success_url:`${base}/success`,fail_url:`${base}/fail`,cancel_url:`${base}/cancel`,ipn_url:`${base}/ipn`,cus_name:parsed.data.donorName,cus_email:parsed.data.donorEmail,cus_phone:parsed.data.donorPhone,cus_add1:"Bangladesh",cus_city:"Dhaka",cus_country:"Bangladesh",shipping_method:"NO",product_name:"Seba Foundation donation",product_category:"Donation",product_profile:"general",value_a:donation.id});
    try{
      const response=await this.fetcher(`${host(c.live)}/gwprocess/v4/api.php`,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
      if(!response.ok)throw new Error("Gateway request failed");
      const result=await response.json() as {status?:string;GatewayPageURL?:string};
      const gatewayUrl=result.GatewayPageURL?new URL(result.GatewayPageURL):null;
      if(result.status!=="SUCCESS"||!gatewayUrl||gatewayUrl.protocol!=="https:"||gatewayUrl.hostname!==new URL(host(c.live)).hostname)throw new Error("Gateway rejected the payment session");
      return {donationId:donation.id,gatewayUrl:gatewayUrl.toString()};
    }catch{
      await this.donations.markPaymentSessionFailed(donation.id);
      throw new AuthError("Could not start a payment session. Please try again.",502,"PAYMENT_SESSION_FAILED");
    }
  }
  async validate(valId:string,expectedTransactionId:string){
    const c=this.settings(),url=new URL(`${host(c.live)}/validator/api/validationserverAPI.php`);
    url.searchParams.set("val_id",valId);url.searchParams.set("store_id",c.storeId);url.searchParams.set("store_passwd",c.password);url.searchParams.set("format","json");
    const response=await this.fetcher(url,{method:"GET",cache:"no-store"});if(!response.ok)throw new AuthError("Payment validation is temporarily unavailable",502,"PAYMENT_VALIDATION_UNAVAILABLE");
    const raw=await response.json() as Partial<GatewayResult>;
    if(raw.APIConnect!=="DONE")throw new AuthError("Gateway validation could not be authenticated",502,"PAYMENT_VALIDATION_UNAVAILABLE");
    if(!raw.tran_id||raw.tran_id!==expectedTransactionId||!raw.value_a||!raw.val_id||raw.val_id!==valId)throw new AuthError("Gateway validation did not match the payment",400,"PAYMENT_MISMATCH");
    const donation=await this.donations.donationByTransactionId(expectedTransactionId);
    if(!donation||donation.id!==raw.value_a||donation.paymentMethod!=="SSLCOMMERZ")throw new AuthError("Payment does not match a donation",404,"PAYMENT_NOT_FOUND");
    const currency=raw.currency_type||raw.currency;
    const amount=raw.currency_amount||raw.amount;
    if(!amount||!raw.amount||money(amount)!==money(donation.amount)||money(raw.amount)!==money(donation.amount)||currency!==donation.currency||raw.currency!==donation.currency||raw.currency_type!==donation.currency)throw new AuthError("Payment amount or currency does not match",400,"PAYMENT_MISMATCH");
    const status=raw.status?.toUpperCase();
    if(status!=="VALID"&&status!=="VALIDATED"&&status!=="FAILED"&&status!=="CANCEL"&&status!=="CANCELLED")throw new AuthError("Payment has not been validated",400,"PAYMENT_NOT_VALIDATED");
    if(raw.risk_level!=="0"&&raw.risk_level!=="1")throw new AuthError("Gateway risk status is missing",400,"PAYMENT_NOT_VALIDATED");
    const applied=await this.donations.applyGatewayResult({transactionId:expectedTransactionId,donationId:donation.id,validationId:raw.val_id,status,amount:Number(amount),currency,riskLevel:raw.risk_level});
    if(applied.newlyVerified&&env.NODE_ENV!=="test"){
      const escape=(text:string)=>text.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
      await sendVerifiedPaymentReceiptSafely(sendSebaEmail,donation.donorEmail,"Your Seba Foundation donation receipt",`<p>Thank you, ${escape(donation.donorName)}, for supporting Seba Foundation.</p><p>Donation: ${donation.amount.toFixed(2)} ${escape(donation.currency)}</p><p>Reference: ${escape(expectedTransactionId)}</p><p>Payment verification: confirmed.</p>`);
    }
    return applied;
  }
  async getDonationId(transactionId:string){return (await this.donations.donationByTransactionId(transactionId))?.id;}
}
