import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError } from "../utils/http-error";

type Db = PrismaClient | Prisma.TransactionClient;
type Page = { q?:string; page:number; pageSize:number; category?:string };
const objectId = (id:string) => /^[a-f\d]{24}$/i.test(id);
const notFound = () => new AuthError("Record not found",404,"NOT_FOUND");
const pageResult = <T>(items:T[], total:number, p:Page) => ({items,total,page:p.page,pageSize:p.pageSize,pages:Math.ceil(total/p.pageSize)});
const search = (q?:string) => q ? { OR:[{title:{contains:q, mode:"insensitive" as const}},{description:{contains:q,mode:"insensitive" as const}}] } : {};
function volunteerPrismaDiagnostic(error:unknown){
  const candidate=error as {name?:unknown;code?:unknown;clientVersion?:unknown;meta?:Record<string,unknown>};
  const safeName=typeof candidate?.name==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(candidate.name)?candidate.name:"UnknownError";
  const code=typeof candidate?.code==="string"&&/^P\d{4}$/.test(candidate.code)?candidate.code:undefined;
  const clientVersion=typeof candidate?.clientVersion==="string"&&/^\d+\.\d+\.\d+$/.test(candidate.clientVersion)?candidate.clientVersion:undefined;
  const meta=candidate?.meta??{};
  const modelName=typeof meta.modelName==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(meta.modelName)?meta.modelName:undefined;
  const fieldName=typeof meta.field_name==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(meta.field_name)?meta.field_name:undefined;
  const target=Array.isArray(meta.target)?meta.target.filter((item):item is string=>typeof item==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(item)).slice(0,12):undefined;
  return {errorName:safeName,...(code?{prismaCode:code}:{}),...(clientVersion?{clientVersion}:{}),...(modelName?{modelName}:{}),...(fieldName?{fieldName}:{}),...(target?.length?{target}:{})};
}

export class NgoService {
  constructor(private db:PrismaClient=prisma) {}
  async listPrograms(p:Page, publicOnly=true, status?:"DRAFT"|"PUBLISHED") { const where={...search(p.q),...(p.category?{category:p.category}:{}),...(status?{status}:publicOnly?{status:"PUBLISHED" as const}:{})}; const [items,total]=await Promise.all([this.db.program.findMany({where,orderBy:[{isFeatured:"desc"},{createdAt:"desc"}],skip:(p.page-1)*p.pageSize,take:p.pageSize}),this.db.program.count({where})]); return pageResult(items,total,p); }
  async getProgram(idOrSlug:string, publicOnly=true) { const item=await this.db.program.findFirst({where:{...(objectId(idOrSlug)?{id:idOrSlug}:{slug:idOrSlug}),...(publicOnly?{status:"PUBLISHED"}:{})}}); if(!item) throw notFound(); return item; }
  async saveProgram(data:any,id?:string) { if(id && !objectId(id)) throw new AuthError("Invalid id",400); try { return id?await this.db.program.update({where:{id},data}):await this.db.program.create({data}); } catch(e){ if((e as {code?:string}).code==="P2002") throw new AuthError("That slug is already in use",409,"DUPLICATE_SLUG"); throw e; } }
  async deleteProgram(id:string) { if(!objectId(id)) throw new AuthError("Invalid id",400); const [linked, donations]=await Promise.all([this.db.event.count({where:{programId:id}}),this.db.donation.count({where:{programId:id}})]); if(linked||donations) throw new AuthError("This program is linked to events or donations and cannot be deleted",409); return this.db.program.delete({where:{id}}); }
  async listEvents(p:Page,publicOnly=true,upcoming?:boolean,status?:"DRAFT"|"PUBLISHED") { const where={...search(p.q),...(status?{status}:publicOnly?{status:"PUBLISHED" as const}:{}),...(upcoming===undefined?{}:{startDate:upcoming?{gte:new Date()}:{lt:new Date()}})}; const [items,total]=await Promise.all([this.db.event.findMany({where,orderBy:{startDate:upcoming===false?"desc":"asc"},skip:(p.page-1)*p.pageSize,take:p.pageSize}),this.db.event.count({where})]); return pageResult(items,total,p); }
  async getEvent(idOrSlug:string,publicOnly=true) { const item=await this.db.event.findFirst({where:{...(objectId(idOrSlug)?{id:idOrSlug}:{slug:idOrSlug}),...(publicOnly?{status:"PUBLISHED"}:{})}}); if(!item) throw notFound(); return item; }
  async saveEvent(data:any,id?:string) { if(id && !objectId(id)) throw new AuthError("Invalid id",400); if(data.programId && !(await this.db.program.findUnique({where:{id:data.programId}}))) throw new AuthError("Linked program was not found",400,"INVALID_PROGRAM"); try{return id?await this.db.event.update({where:{id},data}):await this.db.event.create({data});}catch(e){if((e as {code?:string}).code==="P2002")throw new AuthError("That slug is already in use",409,"DUPLICATE_SLUG");throw e;} }
  async deleteEvent(id:string){return this.db.event.delete({where:{id}});}
  async createDonation(data:any,userId?:string) { if(data.programId && !(await this.db.program.findFirst({where:{id:data.programId,status:"PUBLISHED"}}))) throw new AuthError("Selected program is unavailable",400); const normalized={...data,donorEmail:data.donorEmail.trim().toLowerCase(),transactionId:data.transactionId?.trim().toUpperCase()||null}; if(normalized.transactionId && await this.db.donation.findUnique({where:{transactionId:normalized.transactionId}})) throw new AuthError("Transaction reference has already been submitted",409,"DUPLICATE_TRANSACTION"); try{return await this.db.donation.create({data:{...normalized,userId:userId??null,status:"PENDING"}});}catch(e){if((e as {code?:string}).code==="P2002")throw new AuthError("Transaction reference has already been submitted",409,"DUPLICATE_TRANSACTION");throw e;} }
  async donationByTransactionId(transactionId:string){return this.db.donation.findUnique({where:{transactionId}});}
  async markPaymentSessionFailed(id:string){await this.db.donation.updateMany({where:{id,paymentMethod:"SSLCOMMERZ",status:"PENDING"},data:{paymentStatus:"SESSION_FAILED"} as any});}
  async applyGatewayResult(input:{transactionId:string;donationId:string;validationId:string;status:"VALID"|"VALIDATED"|"FAILED"|"CANCEL"|"CANCELLED";amount:number;currency:string;riskLevel:string}){
    const donation=await this.db.donation.findUnique({where:{transactionId:input.transactionId}}) as (Awaited<ReturnType<typeof this.getDonation>> & {paymentMethod:string;gatewayValidationId:string|null})|null;
    if(!donation||donation.id!==input.donationId||donation.paymentMethod!=="SSLCOMMERZ")throw new AuthError("Payment does not match a donation",404,"PAYMENT_NOT_FOUND");
    if(donation.amount!==input.amount||donation.currency!==input.currency)throw new AuthError("Payment amount or currency does not match",400,"PAYMENT_MISMATCH");
    if(input.status==="VALID"||input.status==="VALIDATED"){
      if(input.riskLevel==="1"){if(donation.status==="PENDING")await this.db.donation.updateMany({where:{id:donation.id,status:"PENDING"},data:{paymentStatus:"RISK_REVIEW"} as any});return {status:"RISK_REVIEW" as const,newlyVerified:false};}
      if(donation.status==="VERIFIED"&&donation.gatewayValidationId===input.validationId)return {status:"VERIFIED" as const,newlyVerified:false};
      if(donation.status!=="PENDING")throw new AuthError("Donation is no longer payable",409,"PAYMENT_ALREADY_PROCESSED");
      return this.db.$transaction(async tx=>{
        const updated=await tx.donation.updateMany({where:{id:donation.id,status:"PENDING",paymentMethod:"SSLCOMMERZ"} as any,data:{status:"VERIFIED",paymentStatus:"VALIDATED",gatewayValidationId:input.validationId,verifiedAt:new Date()} as any});
        if(updated.count!==1){const current=await tx.donation.findUnique({where:{id:donation.id}}) as {status:string;gatewayValidationId:string|null}|null;if(current?.status==="VERIFIED"&&current.gatewayValidationId===input.validationId)return {status:"VERIFIED" as const,newlyVerified:false};throw new AuthError("Payment was already processed",409,"PAYMENT_ALREADY_PROCESSED");}
        if(donation.programId)await tx.program.update({where:{id:donation.programId},data:{raisedAmount:{increment:donation.amount}}});
        return {status:"VERIFIED" as const,newlyVerified:true};
      });
    }
    const failureStatus=input.status==="CANCEL"?"CANCELLED":input.status;
    if(donation.status==="PENDING")await this.db.donation.updateMany({where:{id:donation.id,status:"PENDING",paymentMethod:"SSLCOMMERZ"},data:{status:"FAILED",paymentStatus:failureStatus} as any});
    return {status:failureStatus,newlyVerified:false};
  }
  async trackDonation(id:string,email:string) { if(!objectId(id)||!email.includes("@")) throw new AuthError("No donation matched those details",404,"NOT_FOUND"); const row=await this.db.donation.findFirst({where:{id,donorEmail:email.trim().toLowerCase()},select:{id:true,amount:true,currency:true,status:true,createdAt:true,verifiedAt:true}}); if(!row) throw new AuthError("No donation matched those details",404,"NOT_FOUND"); return row; }
  async myDonations(userId:string) { return this.db.donation.findMany({where:{userId},select:{id:true,amount:true,currency:true,status:true,createdAt:true,verifiedAt:true,programId:true},orderBy:{createdAt:"desc"},take:50}); }
  async listDonations(p:Page,status?:string) { const where={...(p.q?{OR:[{donorName:{contains:p.q,mode:"insensitive" as const}},{donorEmail:{contains:p.q,mode:"insensitive" as const}},{transactionId:{contains:p.q,mode:"insensitive" as const}}]}:{}),...(status?{status:status as any}:{})}; const [items,total]=await Promise.all([this.db.donation.findMany({where,orderBy:{createdAt:"desc"},skip:(p.page-1)*p.pageSize,take:p.pageSize,select:{id:true,donorName:true,donorEmail:true,amount:true,currency:true,transactionId:true,paymentMethod:true,paymentStatus:true,status:true,createdAt:true,programId:true,isAnonymous:true} as any}),this.db.donation.count({where})]);return pageResult(items,total,p); }
  async getDonation(id:string){if(!objectId(id))throw new AuthError("Invalid id",400);const d=await this.db.donation.findUnique({where:{id}});if(!d)throw notFound();return d;}
  async transitionDonation(id:string,status:"VERIFIED"|"REFUNDED"|"FAILED",transactionId?:string){
    const existing=await this.getDonation(id); if(existing.status===status) return existing;
    if(status==="VERIFIED"&&existing.status!=="PENDING") throw new AuthError("Only pending donations can be verified",409);
    if(status==="VERIFIED"&&existing.paymentMethod==="SSLCOMMERZ") throw new AuthError("SSLCommerz payments require gateway validation",403,"GATEWAY_VALIDATION_REQUIRED");
    if(status==="REFUNDED"&&existing.status!=="VERIFIED") throw new AuthError("Only verified donations can be refunded",409);
    if(status==="FAILED"&&existing.status!=="PENDING") throw new AuthError("Only pending donations can be marked failed",409);
    const ref=transactionId?.trim().toUpperCase()||existing.transactionId;
    if(status==="VERIFIED"&&existing.paymentMethod==="MANUAL"&&!ref) throw new AuthError("A transaction reference is required before verification",400);
    if(ref && ref!==existing.transactionId && await this.db.donation.findUnique({where:{transactionId:ref}})) throw new AuthError("Transaction reference has already been used",409);
    return this.db.$transaction(async tx=>{
      const update=await tx.donation.updateMany({where:{id,status:existing.status},data:{status,transactionId:ref??null,verifiedAt:status==="VERIFIED"?new Date():existing.verifiedAt}});
      if(update.count!==1) throw new AuthError("Donation status changed; reload and try again",409);
      if(existing.programId&&status==="VERIFIED") await tx.program.update({where:{id:existing.programId},data:{raisedAmount:{increment:existing.amount}}});
      if(existing.programId&&status==="REFUNDED") { const dec=await tx.program.updateMany({where:{id:existing.programId,raisedAmount:{gte:existing.amount}},data:{raisedAmount:{decrement:existing.amount}}}); if(dec.count!==1) throw new AuthError("Program raised amount is inconsistent; refund was not completed",409); }
      return tx.donation.findUniqueOrThrow({where:{id}});
    });
  }
  async submitVolunteer(data:any,userId?:string){
    console.info("Volunteer Prisma create starting",{model:"VolunteerApplication"});
    try{
      const application=await this.db.volunteerApplication.create({data:{...data,email:data.email.toLowerCase(),userId:userId??null,status:"PENDING"}});
      console.info("Volunteer Prisma create succeeded",{model:"VolunteerApplication",status:application.status});
      return application;
    }catch(error){
      console.error("Volunteer Prisma create failed",volunteerPrismaDiagnostic(error));
      throw error;
    }
  }
  async myApplications(userId:string){return this.db.volunteerApplication.findMany({where:{userId},orderBy:{createdAt:"desc"}});}
  async getVolunteer(id:string){if(!objectId(id))throw new AuthError("Invalid id",400);const app=await this.db.volunteerApplication.findUnique({where:{id}});if(!app)throw notFound();return app;}
  async listVolunteers(p:Page,status?:string){const where={...(p.q?{OR:[{fullName:{contains:p.q,mode:"insensitive" as const}},{email:{contains:p.q,mode:"insensitive" as const}}]}:{}),...(status?{status:status as any}:{})};const [items,total]=await Promise.all([this.db.volunteerApplication.findMany({where,orderBy:{createdAt:"desc"},skip:(p.page-1)*p.pageSize,take:p.pageSize}),this.db.volunteerApplication.count({where})]);return pageResult(items,total,p);}
  async reviewVolunteer(id:string,data:any){return this.db.volunteerApplication.update({where:{id},data:{...data,approvedAt:data.status==="APPROVED"?new Date():undefined}});}
  async listNotices(p:Page,publicOnly=true,isPublished?:boolean){const where={...(p.q?{OR:[{title:{contains:p.q,mode:"insensitive" as const}},{content:{contains:p.q,mode:"insensitive" as const}}]}:{}),...(isPublished===undefined?(publicOnly?{isPublished:true,AND:[{OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]}]}:{}) : {isPublished})};const [items,total]=await Promise.all([this.db.notice.findMany({where,orderBy:{createdAt:"desc"},skip:(p.page-1)*p.pageSize,take:p.pageSize}),this.db.notice.count({where})]);return pageResult(items,total,p);}
  async getNotice(idOrSlug:string,publicOnly=true){const n=await this.db.notice.findFirst({where:{...(objectId(idOrSlug)?{id:idOrSlug}:{slug:idOrSlug}),...(publicOnly?{isPublished:true,AND:[{OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]}]}:{})}});if(!n)throw notFound();return n;}
  async saveNotice(data:any,id?:string){try{return id?await this.db.notice.update({where:{id},data}):await this.db.notice.create({data});}catch(e){if((e as {code?:string}).code==="P2002")throw new AuthError("That slug is already in use",409);throw e;}}
  async deleteNotice(id:string){return this.db.notice.delete({where:{id}});}
  async submitContact(data:any){return this.db.contactMessage.create({data:{name:data.name,email:data.email.toLowerCase(),phone:data.phone||null,subject:data.subject,message:data.message}});}
  async listContacts(p:Page,status?:string){const where={...(p.q?{OR:[{name:{contains:p.q,mode:"insensitive" as const}},{email:{contains:p.q,mode:"insensitive" as const}},{subject:{contains:p.q,mode:"insensitive" as const}}]}:{}),...(status?{status:status as any}:{})};const [items,total]=await Promise.all([this.db.contactMessage.findMany({where,orderBy:{createdAt:"desc"},skip:(p.page-1)*p.pageSize,take:p.pageSize}),this.db.contactMessage.count({where})]);return pageResult(items,total,p);}
  async updateContact(id:string,data:any,handledById:string){return this.db.contactMessage.update({where:{id},data:{...data,...(data.status==="REPLIED"?{repliedAt:new Date()}:{}),handledById}});}
  async getContact(id:string){const m=await this.db.contactMessage.findUnique({where:{id}});if(!m)throw notFound();return m;}
}
