import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin = req.headers.get("origin");
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== req.nextUrl.host) {
          return NextResponse.json(
            { success: false, error: { code: "ORIGIN_NOT_ALLOWED", message: "مصدر الطلب غير مسموح" } },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          { success: false, error: { code: "ORIGIN_NOT_ALLOWED", message: "مصدر الطلب غير مسموح" } },
          { status: 403 }
        );
      }
    }
  }
  const res = NextResponse.next();
  // Security headers
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
  // Locale cookie default
  if (!req.cookies.get("pp_locale")) {
    res.cookies.set("pp_locale", "ar", { path: "/", maxAge: 31536000, sameSite: "lax" });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
