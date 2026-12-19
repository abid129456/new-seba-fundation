export type LanguagePreference="en"|"bn";
export interface PreferenceStorage{getItem(key:string):string|null;setItem(key:string,value:string):void}
export function readLanguagePreference(storage:PreferenceStorage|undefined):LanguagePreference{try{return storage?.getItem("seba-language")==="bn"?"bn":"en"}catch{return "en"}}
export function writeLanguagePreference(storage:PreferenceStorage|undefined,language:LanguagePreference):void{try{storage?.setItem("seba-language",language)}catch{/* Storage can be unavailable in restricted browser contexts. */}}
