import {z} from "zod";
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(`${v}T00:00:00.000Z`);return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v},"Invalid date");
export const reportRangeSchema=z.object({from:day,to:day}).refine(({from,to})=>from<=to,{message:"Start date must be before or equal to end date",path:["to"]}).refine(({from,to})=>Date.parse(`${to}T00:00:00Z`)-Date.parse(`${from}T00:00:00Z`)<=366*5*86400000,{message:"Date range cannot exceed five years",path:["to"]});
export type ReportRange=z.infer<typeof reportRangeSchema>;
