import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Optimistic check: no cookie → straight to the login page.
// Full DB validation still happens in API routes, the dashboard shell and PlayerBar.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/manage-jfc")) {
    if (request.cookies.get("jfc_admin_token")?.value) return NextResponse.next();
    return NextResponse.redirect(new URL("/manage-jfc", request.url));
  }

  if (request.cookies.get("jfc_player_token")?.value) return NextResponse.next();
  return NextResponse.redirect(new URL(`/masuk?next=${encodeURIComponent(pathname + search)}`, request.url));
}

export const config = {
  matcher: [
    "/manage-jfc/dashboard/:path*",
    "/",
    "/event/:path*",
    "/jersey/:path*",
    "/vote/:path*",
    "/highlight/:path*",
    "/profil",
  ],
};
