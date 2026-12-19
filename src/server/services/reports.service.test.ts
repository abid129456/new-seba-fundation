import assert from "node:assert/strict";
import {test} from "node:test";
import {createAccessToken} from "../lib/auth";
import {createMemoryUserRepository,userFixture} from "../test-utils/memory-users";
import {AuthService} from "./auth.service";
import {createReportExportHandler,reportAdminGuard} from "./reports.handlers";
import {getAdminReport,reportDateWhere,reportsCsv,summarizeAdminReport} from "./reports.service";
import {reportRangeSchema} from "../validations/reports";

const range={from:"2026-01-15",to:"2026-03-02"};
const at=(date:string)=>new Date(`${date}T12:00:00.000Z`);
function fixture(){return summarizeAdminReport(range,{donations:[{amount:100,status:"VERIFIED",programId:"p1",createdAt:at("2026-01-20")},{amount:40,status:"PENDING",programId:"p1",createdAt:at("2026-02-01")},{amount:25,status:"REFUNDED",programId:null,createdAt:at("2026-02-02")},{amount:60,status:"FAILED",programId:"p2",createdAt:at("2026-03-01")}],programs:[{id:"p1",title:"Learning",status:"PUBLISHED",goalAmount:500,raisedAmount:100},{id:"p2",title:"Health",status:"DRAFT",goalAmount:200,raisedAmount:0}],allPrograms:[{id:"p1",title:'Learning "Together"'},{id:"p2",title:"Health"}],events:[{status:"PUBLISHED",startDate:at("2026-04-01")}],volunteers:[{status:"PENDING"},{status:"ACTIVE"}],users:7,messages:2},at("2026-03-01"))}

test("report date validation and Mongo query bounds use an inclusive UTC date range",()=>{
 assert.equal(reportRangeSchema.safeParse(range).success,true);assert.equal(reportRangeSchema.safeParse({from:"2026-02-30",to:"2026-03-02"}).success,false);assert.equal(reportRangeSchema.safeParse({from:"2026-03-03",to:"2026-03-02"}).success,false);assert.equal(reportRangeSchema.safeParse({from:"2020-01-01",to:"2026-01-01"}).success,false);
 const where=reportDateWhere(range);assert.equal(where.createdAt.gte.toISOString(),"2026-01-15T00:00:00.000Z");assert.equal(where.createdAt.lt.toISOString(),"2026-03-03T00:00:00.000Z");
});
test("server report loader fetches date-scoped records and aggregates",async()=>{
 const calls:{name:string;args:unknown}[]=[];
 const find=(name:string,data:unknown[])=>async(args:unknown)=>{calls.push({name,args});return data};
 const count=(name:string,value:number)=>async(args:unknown)=>{calls.push({name,args});return value};
 const db={donation:{findMany:find("donations",[{amount:100,status:"VERIFIED",programId:"p1",createdAt:at("2026-01-20")}])},program:{findMany:find("programs",[{id:"p1",title:"Learning",status:"PUBLISHED",goalAmount:500,raisedAmount:100}])},event:{findMany:find("events",[{status:"PUBLISHED",startDate:at("2026-04-01")}])},volunteerApplication:{findMany:find("volunteers",[{status:"PENDING"},{status:"ACTIVE"}])},user:{count:count("users",7)},contactMessage:{count:count("messages",2)}};
 // Prisma exposes the same program delegate for both scoped and unscoped findMany calls.
 db.program.findMany=async(args:unknown)=>{const scoped=(args as {where?:unknown}).where!==undefined;calls.push({name:scoped?"programs":"allPrograms",args});return scoped?[{id:"p1",title:"Learning",status:"PUBLISHED",goalAmount:500,raisedAmount:100}]:[{id:"p1",title:"Learning"}]};
 const report=await getAdminReport(range,db as never);assert.equal(report.users,7);assert.equal(report.messagesUnread,2);assert.equal(report.donations.verifiedAmount,100);
 for(const name of ["donations","programs","events","volunteers","users"]){const args=calls.find(c=>c.name===name)?.args as {where:{createdAt:{gte:Date;lt:Date}}};assert.equal(args.where.createdAt.gte.toISOString(),"2026-01-15T00:00:00.000Z");assert.equal(args.where.createdAt.lt.toISOString(),"2026-03-03T00:00:00.000Z")}
 assert.deepEqual((calls.find(c=>c.name==="messages")?.args as {where:{status:string}}).where.status,"NEW");assert.equal((calls.find(c=>c.name==="allPrograms")?.args as {where?:unknown}).where,undefined);
});
test("report calculations count statuses and include only verified revenue in monthly and program totals",()=>{
 const r=fixture();assert.deepEqual([r.donations.total,r.donations.verified,r.donations.pending,r.donations.refunded,r.donations.failed],[4,1,1,1,1]);assert.equal(r.donations.verifiedAmount,100);assert.deepEqual(r.months.map(m=>[m.count,m.amount]),[[1,100],[0,0],[0,0]]);assert.equal(r.programDonations[0]?.title,'Learning "Together"');assert.deepEqual([r.programDonations[0]?.donations,r.programDonations[0]?.verifiedDonations,r.programDonations[0]?.verifiedAmount],[2,1,100]);assert.equal(r.unassigned?.verifiedAmount,0);assert.equal(r.volunteers.PENDING,1);assert.equal(r.events.published,1);
});
test("CSV response has correct headers, range filename, escaped values, and no donor details",async()=>{
 const report=fixture(),csv=reportsCsv(report);assert.match(csv,/"Learning ""Together"""/);assert.match(csv,/"Verified donation amount","","100"/);assert.match(csv,/"Monthly","Jan 2026","1","100"/);assert.doesNotMatch(csv,/donorEmail|donorName/);
 const repo=createMemoryUserRepository([userFixture({id:"64c13ab08edf48a008793cad",role:"ADMIN"})]);const handler=createReportExportHandler(async()=>report,reportAdminGuard(new AuthService(repo.repository)));const token=createAccessToken("64c13ab08edf48a008793cad",0);const response=await handler(new Request(`http://localhost/api/admin/reports/export?from=${range.from}&to=${range.to}`,{headers:{Cookie:`seba_session=${token}`}}));assert.equal(response.status,200);assert.equal(response.headers.get("content-type"),"text/csv; charset=utf-8");assert.ok(response.headers.get("content-disposition")?.includes("seba-report-2026-01-15-to-2026-03-02.csv"));assert.match(await response.text(),/Verified donation amount/);
});
test("report export rejects missing sessions and normal USER accounts",async()=>{
 const admin=userFixture({id:"64c13ab08edf48a008793cad",role:"ADMIN"}),member=userFixture({id:"64c13ab08edf48a008793cae",role:"USER"}),repo=createMemoryUserRepository([admin,member]),handler=createReportExportHandler(async()=>fixture(),reportAdminGuard(new AuthService(repo.repository))),url="http://localhost/api/admin/reports/export?from=2026-01-15&to=2026-03-02";
 assert.equal((await handler(new Request(url))).status,401);const token=createAccessToken(member.id,0);const denied=await handler(new Request(url,{headers:{Cookie:`seba_session=${token}`}}));assert.equal(denied.status,403);
});
