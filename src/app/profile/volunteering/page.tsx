"use client";
import {useEffect,useState} from "react";
import {AccountSubpage} from "@/components/account-subpage";
import {useLanguage} from "@/i18n/language";

type Application={id:string;status:string;createdAt:string;motivation:string;adminNote?:string|null};
export default function Page(){
 const {t}=useLanguage();const [items,setItems]=useState<Application[]>([]),[error,setError]=useState("");
 useEffect(()=>{fetch("/api/volunteers/mine").then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||"Sign in to view your applications");setItems(d.applications)}).catch(e=>setError(e.message))},[]);
 return <AccountSubpage title="volunteerApplications">{error&&<p role="alert">{error} · <a href="/login">{t("signIn")}</a></p>}{items.map(x=><article className="ngo-receipt" key={x.id}><b>{t(x.status.toLowerCase())}</b><span>{t("submitted")} {new Date(x.createdAt).toLocaleDateString()}</span><p>{x.motivation}</p>{x.adminNote&&<small>{t("adminNote")}: {x.adminNote}</small>}</article>)}</AccountSubpage>
}
