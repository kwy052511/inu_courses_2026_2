import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/"

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // 로그인된 사용자를 users 테이블에 자동 저장/동기화
      const userMeta = data.user.user_metadata || {}
      await supabase.from("users").upsert({
        id: data.user.id,
        email: data.user.email,
        full_name: userMeta.full_name || userMeta.name || data.user.email?.split("@")[0] || "사용자",
        avatar_url: userMeta.avatar_url || userMeta.picture || "",
        updated_at: new Date().toISOString(),
      })

      // 메인 페이지로 리다이렉트
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // 에러 발생 시에도 메인 페이지로 이동
  return NextResponse.redirect(`${origin}/?auth_error=true`)
}
