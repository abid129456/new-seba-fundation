import { createUsersHandlers } from "@/server/services/users.handlers";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return createUsersHandlers().getUser(request, id);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return createUsersHandlers().updateUser(request, id);
}
