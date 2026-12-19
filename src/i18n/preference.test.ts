import assert from "node:assert/strict";
import test from "node:test";
import {readLanguagePreference,writeLanguagePreference} from "./preference";

test("language preference accepts supported values and survives reloads",()=>{const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)||null,setItem:(key:string,value:string)=>{values.set(key,value)}};assert.equal(readLanguagePreference(storage),"en");writeLanguagePreference(storage,"bn");assert.equal(readLanguagePreference(storage),"bn");writeLanguagePreference(storage,"en");assert.equal(readLanguagePreference(storage),"en");values.set("seba-language","fr");assert.equal(readLanguagePreference(storage),"en")});
test("language preference falls back when storage is unavailable",()=>{const storage={getItem(){throw new Error("unavailable")},setItem(){throw new Error("unavailable")}};assert.equal(readLanguagePreference(storage),"en");assert.doesNotThrow(()=>writeLanguagePreference(storage,"bn"))});
