function notFound(request: Request) {
  return Response.json({ error: "Not found", path: new URL(request.url).pathname }, { status: 404 });
}

export const GET = notFound;
export const POST = notFound;
export const PATCH = notFound;
export const PUT = notFound;
export const DELETE = notFound;
