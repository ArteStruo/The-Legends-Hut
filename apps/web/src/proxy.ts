import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends signed-out visitors from /admin to the login page. This is only a fast,
 * optimistic check for the session cookie: the API checks the session and the
 * staff member's role on every request (project plan, section 7).
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("lh_refresh") || request.cookies.has("lh_access");
  if (!hasSession) {
    const url = new URL("/admin/login", request.url);
    const next = request.nextUrl.pathname + request.nextUrl.search;
    if (next !== "/admin") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/((?!login).*)"],
};
