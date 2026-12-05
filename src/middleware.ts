import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-edge";

const PUBLIC_EXACT = new Set([
  "/",
  "/about",
  "/features",
  "/pricing",
  "/blog",
  "/contact",
  "/login",
  "/register",
  "/privacy",
  "/terms",
  "/forbidden",
  "/server-error",
]);

function isPublic(pathname: string) {
  if (PUBLIC_EXACT.has(pathname)) return true;
  if (pathname.startsWith("/blog/")) return true;
  return false;
}

function forbidden(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/forbidden";
  url.search = "";
  return NextResponse.rewrite(url, { status: 403 });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin")) {
    if (session.role !== "ADMIN" && session.role !== "STAFF") return forbidden(request);
    if ((pathname === "/admin/roles" || pathname.startsWith("/admin/roles/")) && session.role !== "ADMIN") {
      return forbidden(request);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|.*\\..*).*)"],
};
