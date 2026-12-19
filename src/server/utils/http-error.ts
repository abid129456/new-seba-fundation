export class AuthError extends Error {
  constructor(message: string, readonly statusCode: number, readonly code?: string, readonly fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "AuthError";
  }
}

export function errorResponse(error: unknown): Response {
  const candidate = error as { statusCode?: number; message?: string; code?: string; fieldErrors?: Record<string, string[]> };
  const status = typeof candidate?.statusCode === "number" ? candidate.statusCode : 500;
  if (status >= 500 && !(error instanceof AuthError)) console.error(error);
  const message = status >= 500 && process.env.NODE_ENV === "production"
    ? "Internal server error"
    : candidate?.message ?? "Unexpected server error";
  return Response.json({ error: message, ...(candidate?.code ? { code: candidate.code } : {}), ...(candidate?.fieldErrors ? { fieldErrors: candidate.fieldErrors } : {}) }, { status });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AuthError("Request body must be valid JSON", 400, "INVALID_JSON");
  }
}
