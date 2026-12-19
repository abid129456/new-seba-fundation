export function GET() {
  return Response.json({ status: "ok", service: "seba-foundation", timestamp: new Date().toISOString() });
}
