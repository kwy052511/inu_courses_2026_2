import { NextResponse } from "next/server"
import {
  verifyAdminPassword,
  createAdminSessionToken,
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
} from "@/lib/admin/auth"

// IP별 실패 횟수 및 차단 관리 (메모리 캐시)
// 5회 연속 실패 시 1분간 차단
interface RateLimitRecord {
  failCount: number
  blockedUntil: number
}

const rateLimitMap = new Map<string, RateLimitRecord>()

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    return forwarded.split(",")[0].trim()
  }
  const realIp = request.headers.get("x-real-ip")
  if (realIp) return realIp.trim()
  return "unknown"
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const now = Date.now()

    // 1) IP 차단 여부 확인
    const record = rateLimitMap.get(ip)
    if (record && record.blockedUntil > now) {
      const remainingSeconds = Math.ceil((record.blockedUntil - now) / 1000)
      return NextResponse.json(
        {
          code: "TOO_MANY_REQUESTS",
          message: `비밀번호를 5회 연속 잘못 입력하여 ${remainingSeconds}초 동안 접근이 차단되었습니다.`,
        },
        { status: 429 }
      )
    }

    const body = await request.json()
    const { password } = body

    if (!password || typeof password !== "string") {
      return NextResponse.json(
        { code: "BAD_REQUEST", message: "비밀번호를 입력해주세요." },
        { status: 400 }
      )
    }

    // 2) 서버 비밀번호 검증 (crypto.timingSafeEqual 사용)
    const isValid = verifyAdminPassword(password)

    if (!isValid) {
      const currentFail = (record && record.blockedUntil <= now ? 0 : record?.failCount || 0) + 1

      if (currentFail >= 5) {
        // 5회 실패 시 1분간 차단
        rateLimitMap.set(ip, {
          failCount: currentFail,
          blockedUntil: now + 60 * 1000,
        })
        return NextResponse.json(
          {
            code: "BLOCKED",
            message: "비밀번호를 5회 연속 잘못 입력하여 1분간 로그인이 제한됩니다.",
          },
          { status: 429 }
        )
      } else {
        rateLimitMap.set(ip, {
          failCount: currentFail,
          blockedUntil: 0,
        })
        return NextResponse.json(
          {
            code: "INVALID_PASSWORD",
            message: `비밀번호가 올바르지 않습니다. (${currentFail}/5)`,
          },
          { status: 401 }
        )
      }
    }

    // 3) 성공 시 실패 카운트 초기화
    rateLimitMap.delete(ip)

    // 4) 서명된 세션 토큰 생성
    const token = createAdminSessionToken()

    // 5) httpOnly 쿠키 설정
    const response = NextResponse.json({
      success: true,
      message: "관리자 인증 성공",
    })

    const isProduction = process.env.NODE_ENV === "production"

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    })

    return response
  } catch (err: any) {
    console.error("Admin login error:", err)
    return NextResponse.json(
      { code: "SERVER_ERROR", message: "서버 처리 중 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
