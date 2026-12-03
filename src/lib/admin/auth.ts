import "server-only"
import crypto from "crypto"

/**
 * 관리자 세션 쿠키 이름 및 만료 시간 (2시간)
 */
export const ADMIN_COOKIE_NAME = "admin_session"
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 2 // 2시간 (초)

/**
 * 세션 시크릿 키 취득
 */
function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET environment variable is missing")
  }
  return secret
}

/**
 * 토큰 서명 생성 (HMAC-SHA256)
 * token = `${base64(payload)}.${hmac_signature}`
 */
export function createAdminSessionToken(): string {
  const secret = getSessionSecret()
  const payload = {
    role: "admin",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE,
  }

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url")

  return `${payloadB64}.${signature}`
}

/**
 * 토큰 서명 검증 및 만료 시간 확인
 */
export function verifyAdminSessionToken(token: string | null | undefined): boolean {
  if (!token) return false

  try {
    const secret = getSessionSecret()
    const parts = token.split(".")
    if (parts.length !== 2) return false

    const [payloadB64, signature] = parts

    // 1) 서명 위변조 방지 (HMAC 비교)
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(payloadB64)
      .digest("base64url")

    const sigBuffer = Buffer.from(signature)
    const expectedSigBuffer = Buffer.from(expectedSignature)

    if (
      sigBuffer.length !== expectedSigBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)
    ) {
      return false
    }

    // 2) 페이로드 파싱 및 만료시간 확인
    const payloadJson = Buffer.from(payloadB64, "base64url").toString("utf-8")
    const payload = JSON.parse(payloadJson)

    if (payload.role !== "admin") return false

    const now = Math.floor(Date.now() / 1000)
    if (!payload.exp || now > payload.exp) {
      return false
    }

    return true
  } catch (err) {
    console.error("Token verification error:", err)
    return false
  }
}

/**
 * 쿠키 객체나 문자열에서 관리자 인증 여부 확인 (서버 컴포넌트/Route Handler용)
 */
export async function isAdmin(tokenOrCookies?: string | { get: (name: string) => { value: string } | undefined }): Promise<boolean> {
  if (typeof tokenOrCookies === "string") {
    return verifyAdminSessionToken(tokenOrCookies)
  }

  if (tokenOrCookies && typeof tokenOrCookies.get === "function") {
    const cookie = tokenOrCookies.get(ADMIN_COOKIE_NAME)
    return verifyAdminSessionToken(cookie?.value)
  }

  // 인자가 없으면 next/headers의 cookies() 호출
  try {
    const { cookies } = await import("next/headers")
    const cookieStore = await cookies()
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
    return verifyAdminSessionToken(token)
  } catch {
    return false
  }
}

/**
 * 비밀번호 안전 비교 함수 (timing attack 방지)
 */
export function verifyAdminPassword(inputPassword: string): boolean {
  const envPassword = process.env.ADMIN_PASSWORD
  if (!envPassword) {
    console.error("ADMIN_PASSWORD environment variable is missing")
    return false
  }

  const inputHash = crypto.createHash("sha256").update(inputPassword).digest()
  const expectedHash = crypto.createHash("sha256").update(envPassword).digest()

  return crypto.timingSafeEqual(inputHash, expectedHash)
}
