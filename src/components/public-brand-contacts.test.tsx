import assert from "node:assert/strict";
import test from "node:test";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {PublicBrandContacts} from "./public-brand-contacts";
import {DEFAULT_PUBLIC_BRAND,publicBrandFromSettings} from "@/server/services/public-brand";

test("public settings render contact and social links without database access",()=>{const brand=publicBrandFromSettings({foundationName:"Community Care",contactEmail:"hello@example.org",phone:"+8801700000000",address:"Dhaka",websiteUrl:"https://example.org",facebookUrl:"https://facebook.com/example"});const html=renderToStaticMarkup(createElement(PublicBrandContacts,{brand}));for(const expected of ["hello@example.org","+8801700000000","Dhaka","https://example.org","Facebook"])assert.ok(html.includes(expected));assert.equal((html.match(/<a /g)||[]).length,4)});
test("public brand fallback fills missing settings and drops unsafe stored links",()=>{const brand=publicBrandFromSettings({foundationName:" ",shortDescription:" ",websiteUrl:"javascript:alert(1)",logoUrl:"http://unsafe.example/logo.png",facebookUrl:"https://safe.example/u",instagramUrl:"data:text/html,x"});assert.equal(brand.foundationName,DEFAULT_PUBLIC_BRAND.foundationName);assert.equal(brand.shortDescription,DEFAULT_PUBLIC_BRAND.shortDescription);assert.equal(brand.contactEmail,"");assert.equal(brand.websiteUrl,"");assert.equal(brand.logoUrl,"");assert.equal(brand.facebookUrl,"https://safe.example/u");assert.equal(brand.instagramUrl,"")});
