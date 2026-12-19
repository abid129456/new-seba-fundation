import assert from "node:assert/strict";
import {test} from "node:test";
import {isCloudinaryImageUrl,validateImageFile} from "./image-upload";

const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]);
test("image uploads require matching file signatures, supported types, and size bounds",async()=>{
 assert.equal(await validateImageFile(new File([png],"image.png",{type:"image/png"})),true);
 assert.equal(await validateImageFile(new File([png],"spoof.jpg",{type:"image/jpeg"})),false);
 assert.equal(await validateImageFile(new File(["hello"],"fake.gif",{type:"image/gif"})),false);
 assert.equal(await validateImageFile(new File([new Uint8Array(5*1024*1024+1)],"large.png",{type:"image/png"})),false);
});

test("uploaded URLs must be HTTPS image URLs from the configured Cloudinary account",()=>{
 assert.equal(isCloudinaryImageUrl("https://res.cloudinary.com/seba/image/upload/v1/logo.png","seba"),true);
 assert.equal(isCloudinaryImageUrl("http://res.cloudinary.com/seba/image/upload/logo.png","seba"),false);
 assert.equal(isCloudinaryImageUrl("https://attacker.example/seba/image/upload/logo.png","seba"),false);
 assert.equal(isCloudinaryImageUrl("https://res.cloudinary.com/other/image/upload/logo.png","seba"),false);
});
