import assert from "node:assert/strict";
import test from "node:test";
import {settingsSchema} from "./admin-media";

const valid={foundationName:"Seba Foundation",shortDescription:"Community care.",missionStatement:"",contactEmail:"hello@example.org",phone:"",address:"",facebookUrl:"https://facebook.com/seba",instagramUrl:"",youtubeUrl:"",websiteUrl:"https://seba.example",logoUrl:"https://res.cloudinary.com/seba/image/upload/logo.png"};

test("foundation links require HTTPS and reject executable or credential-bearing URLs",()=>{
 assert.equal(settingsSchema.safeParse(valid).success,true);
 for(const websiteUrl of ["javascript:alert(1)","http://seba.example","https://user:pass@seba.example"]){assert.equal(settingsSchema.safeParse({...valid,websiteUrl}).success,false)}
});
