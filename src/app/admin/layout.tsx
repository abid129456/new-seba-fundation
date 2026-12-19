import { headers } from "next/headers";
import { requireAdmin } from "@/server/middleware/auth";
import { normalizeRole } from "@/server/utils/authorization";
import { AdminFrame } from "@/components/admin-frame";
import { redirect } from "next/navigation";
import { AuthError } from "@/server/utils/http-error";

export const dynamic = "force-dynamic";
export default async function Layout({children}:{children:React.ReactNode}){
 try {
  const user=await requireAdmin(new Request("http://localhost",{headers:await headers()}));
  return <AdminFrame name={user.name} role={normalizeRole(user.role)}>{children}</AdminFrame>;
 } catch(error) {
  if(error instanceof AuthError&&error.statusCode===401)redirect("/login");
  if(error instanceof AuthError&&error.statusCode===403)redirect("/profile");
  throw error;
 }
}
