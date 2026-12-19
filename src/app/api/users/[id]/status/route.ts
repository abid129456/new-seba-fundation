import { createUsersHandlers } from "@/server/services/users.handlers";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return createUsersHandlers().updateStatus(request, id);
}
