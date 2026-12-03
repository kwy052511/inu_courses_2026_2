import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const ADMIN_COOKIE_NAME = "admin_session"

/**
 * Base64URL 디코딩
 */
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/")
  while (base64.length % 4) {
    base64 += "="
  }
  return atob(base64)
}

/**
 * Edge Runtime 및 Node 호환 Web Crypto HMAC-SHA256 검증
 */
async function verifyToken(token: string | undefined, secret: string): Promise<boolean> {
  if (!token) return false

  try {
    const parts = token.split(".")
    if (parts.length !== 2) return false

    const [payloadB64, signature] = parts

    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    )

    const expectedSigArray = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64))
    const expectedSigB64 = btoa(String.fromCharCode(...new Uint8Array(expectedSigArray)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "")

    if (expectedSigB64 !== signature) {
      return false
    }

    const payloadJson = base64UrlDecode(payloadB64)
    const payload = JSON.parse(payloadJson)

    if (payload.role !== "admin") return false

    const now = Math.floor(Date.now() / 1000)
    if (!payload.exp || now > payload.exp) {
      return false
    }

    return true
  } catch (err) {
    console.error("Middleware token verification error:", err)
    return false
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // /api/admin/login 및 /api/admin/logout 은 인증 예외
  if (pathname === "/api/admin/login" || pathname === "/api/admin/logout") {
    return NextResponse.next()
  }

  // /admin 또는 /api/admin/* 검사
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/")
  const isAdminApiRoute = pathname.startsWith("/api/admin/")

  if (isAdminRoute || isAdminApiRoute) {
    const sessionToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value
    const secret = process.env.ADMIN_SESSION_SECRET || ""

    const isValid = await verifyToken(sessionToken, secret)

    if (!isValid) {
      // API 요청인 경우 401 JSON 응답
      if (isAdminApiRoute) {
        return NextResponse.json(
          { code: "UNAUTHORIZED", message: "관리자 인증이 필요합니다." },
          { status: 401 }
        )
      }

      // 페이지 요청인 경우 메인 페이지로 리다이렉트
      const url = request.nextUrl.clone()
      url.pathname = "/"
      url.search = ""
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
}
