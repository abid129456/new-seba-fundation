import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  console.info(`${request.method} ${request.nextUrl.pathname}`);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
