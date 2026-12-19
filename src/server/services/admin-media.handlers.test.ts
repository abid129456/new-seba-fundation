import assert from "node:assert/strict";
import test from "node:test";
import {foundationSettings} from "./admin-media.handlers";

test("public settings endpoint rejects unauthenticated reads and writes before database access",async()=>{
 const read=await foundationSettings(new Request("https://seba.test/api/admin/settings"));
 const write=await foundationSettings(new Request("https://seba.test/api/admin/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:"{}"}));
 assert.equal(read.status,401);assert.equal(write.status,401);
});
