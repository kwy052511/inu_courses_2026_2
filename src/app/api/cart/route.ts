import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const supabase = await createClient()

  // 현재 세션의 인증 유저 확인
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized", items: [] }, { status: 401 })
  }

  // cart_items와 courses 조인 조회
  const { data, error } = await supabase
    .from("cart_items")
    .select(`
      id,
      user_id,
      course_id,
      created_at,
      courses (*)
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Cart items join error:", error)
    return NextResponse.json({ error: error.message, items: [] }, { status: 500 })
  }

  console.log("Cart items returned:", JSON.stringify(data))

  return NextResponse.json({ items: data || [] })
}
