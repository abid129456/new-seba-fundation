import { NgoReviewAdmin } from "@/components/ngo-admin"; export default async function Page({params}:{params:Promise<{id:string}>}){return <NgoReviewAdmin kind="volunteers" id={(await params).id}/>}
