import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/kitchen", "/admin", "/orders", "/reservations", "/account"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsSession = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!needsSession) return NextResponse.next();

  const hasSession = request.cookies.has("dinedesk_session");
  if (hasSession) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/kitchen/:path*", "/admin/:path*", "/orders/:path*", "/reservations/:path*", "/account/:path*"],
};
