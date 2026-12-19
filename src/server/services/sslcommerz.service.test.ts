import assert from "node:assert/strict";
import {test} from "node:test";
import {createMemoryNgoDb} from "../test-utils/memory-ngo";
import {NgoService} from "./ngo.service";
import {sendVerifiedPaymentReceiptSafely,SslCommerzService} from "./sslcommerz.service";
import {createSslCommerzHandlers} from "./sslcommerz.handlers";

const input={donorName:"Amina Rahman",donorEmail:"amina@example.org",donorPhone:"01700000000",amount:125.5,currency:"BDT",programId:null,isAnonymous:false};
const config={storeId:"sandbox-store",password:"sandbox-password",live:false,appUrl:"https://seba.example"};
const ok=(body:unknown)=>Response.json(body);

test("receipt email failures are isolated from already verified payments",async()=>{let attempted=false;await assert.doesNotReject(()=>sendVerifiedPaymentReceiptSafely(async()=>{attempted=true;throw new Error("email unavailable")},"donor@example.org","receipt","<p>receipt</p>"));assert.equal(attempted,true)});

test("SSLCommerz initiation creates a pending donation and a server-built sandbox session",async()=>{
 const db=createMemoryNgoDb(),ngo=new NgoService(db as never);let sent:URLSearchParams|undefined;
 const service=new SslCommerzService(ngo,async(_url,init)=>{sent=new URLSearchParams(String(init?.body));return ok({status:"SUCCESS",GatewayPageURL:"https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=abc"})},()=>config);
 const result=await service.initiate(input);const donation=await ngo.getDonation(result.donationId);
 assert.equal(new URL(result.gatewayUrl).hostname,"sandbox.sslcommerz.com");assert.equal(donation.status,"PENDING");assert.equal(donation.paymentMethod,"SSLCOMMERZ");assert.equal((donation as typeof donation&{paymentStatus:string}).paymentStatus,"INITIATED");assert.equal(sent?.get("store_passwd"),"sandbox-password");assert.equal(sent?.get("currency"),"BDT");assert.equal(sent?.get("total_amount"),"125.50");assert.equal(sent?.get("value_a"),donation.id);assert.equal(sent?.get("ipn_url"),"https://seba.example/api/payments/sslcommerz/ipn");
});

test("only matching server validation verifies a payment and replay is idempotent",async()=>{
 const db=createMemoryNgoDb(),ngo=new NgoService(db as never),program=await db.program.create({data:{title:"Learning",status:"PUBLISHED",raisedAmount:0}});
 const donation=await ngo.createDonation({...input,programId:program.id,paymentMethod:"SSLCOMMERZ",transactionId:"SEBA-ABC",paymentStatus:"INITIATED"});
 const gateway={APIConnect:"DONE",status:"VALID",val_id:"val-1",tran_id:"SEBA-ABC",amount:"125.50",currency:"BDT",currency_type:"BDT",currency_amount:"125.50",value_a:donation.id,risk_level:"0"};
 const service=new SslCommerzService(ngo,async()=>ok(gateway),()=>config);
 assert.deepEqual(await service.validate("val-1","SEBA-ABC"),{status:"VERIFIED",newlyVerified:true});assert.deepEqual(await service.validate("val-1","SEBA-ABC"),{status:"VERIFIED",newlyVerified:false});
 assert.equal(((await ngo.getDonation(donation.id)) as typeof donation&{gatewayValidationId:string}).gatewayValidationId,"val-1");assert.equal((await db.program.findUnique({where:{id:program.id}})).raisedAmount,125.5);assert.equal(db.transactionCount,1);
});

test("mismatched payment details, replayed validation IDs, and manual SSL verification cannot verify",async()=>{
 const db=createMemoryNgoDb(),ngo=new NgoService(db as never),donation=await ngo.createDonation({...input,paymentMethod:"SSLCOMMERZ",transactionId:"SEBA-MISMATCH",paymentStatus:"INITIATED"});
 const serviceFor=(result:unknown)=>new SslCommerzService(ngo,async()=>ok(result),()=>config);
 const data={APIConnect:"DONE",status:"VALID",val_id:"val-other",tran_id:"SEBA-MISMATCH",amount:"125.50",currency:"BDT",currency_type:"BDT",currency_amount:"125.50",value_a:donation.id,risk_level:"0"};
 await assert.rejects(()=>serviceFor({...data,val_id:"forged"}).validate("val-other","SEBA-MISMATCH"),{code:"PAYMENT_MISMATCH"});
 await assert.rejects(()=>serviceFor({...data,amount:"1.00"}).validate("val-other","SEBA-MISMATCH"),{code:"PAYMENT_MISMATCH"});
 await assert.rejects(()=>ngo.transitionDonation(donation.id,"VERIFIED"),{code:"GATEWAY_VALIDATION_REQUIRED"});
 assert.equal((await ngo.getDonation(donation.id)).status,"PENDING");
});

test("gateway failure marks a payment failed and never verifies it",async()=>{
 const db=createMemoryNgoDb(),ngo=new NgoService(db as never),donation=await ngo.createDonation({...input,paymentMethod:"SSLCOMMERZ",transactionId:"SEBA-FAILED",paymentStatus:"INITIATED"});
 const service=new SslCommerzService(ngo,async()=>ok({APIConnect:"DONE",status:"FAILED",val_id:"val-failed",tran_id:"SEBA-FAILED",amount:"125.50",currency:"BDT",currency_type:"BDT",currency_amount:"125.50",value_a:donation.id,risk_level:"0"}),()=>config);
 assert.deepEqual(await service.validate("val-failed","SEBA-FAILED"),{status:"FAILED",newlyVerified:false});assert.equal((await ngo.getDonation(donation.id)).status,"FAILED");
});

test("high-risk validated payments stay pending for review",async()=>{
 const db=createMemoryNgoDb(),ngo=new NgoService(db as never),donation=await ngo.createDonation({...input,paymentMethod:"SSLCOMMERZ",transactionId:"SEBA-RISK",paymentStatus:"INITIATED"});
 const service=new SslCommerzService(ngo,async()=>ok({APIConnect:"DONE",status:"VALID",val_id:"val-risk",tran_id:"SEBA-RISK",amount:"125.50",currency:"BDT",currency_type:"BDT",currency_amount:"125.50",value_a:donation.id,risk_level:"1"}),()=>config);
 assert.deepEqual(await service.validate("val-risk","SEBA-RISK"),{status:"RISK_REVIEW",newlyVerified:false});assert.equal((await ngo.getDonation(donation.id)).status,"PENDING");assert.equal((await ngo.getDonation(donation.id) as typeof donation&{paymentStatus:string}).paymentStatus,"RISK_REVIEW");
});

test("browser callback status is ignored unless a server validation ID is checked",async()=>{
 let validations=0;const handlers=createSslCommerzHandlers({getDonationId:async()=>"donation-id",validate:async()=>{validations++;return {status:"VERIFIED"}}} as never);
 const forged=await handlers.success(new Request("https://seba.example/api/payments/sslcommerz/success",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"tran_id=SEBA-abc&status=VALID"}));
 assert.equal(forged.status,303);assert.match(forged.headers.get("location")||"",/payment=pending/);assert.equal(validations,0);
 const validated=await handlers.success(new Request("https://seba.example/api/payments/sslcommerz/success",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"tran_id=SEBA-abc&status=FAILED&val_id=server-checked"}));
 assert.match(validated.headers.get("location")||"",/payment=verified/);assert.equal(validations,1);
});
