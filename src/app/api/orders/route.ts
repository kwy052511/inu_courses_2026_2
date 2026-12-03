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
    return NextResponse.json({ error: "Unauthorized", orders: [] }, { status: 401 })
  }

  // orders와 order_items 조인 조회 (최신순)
  const { data, error } = await supabase
    .from("orders")
    .select(`
      id,
      order_no,
      order_name,
      user_id,
      total_count,
      total_credits,
      total_price,
      status,
      payment_key,
      payment_method,
      paid_at,
      cancelled_at,
      cancel_reason,
      created_at,
      order_items (
        id,
        order_id,
        course_id,
        course_name,
        professor,
        timetable,
        category,
        area,
        credits,
        price,
        created_at
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Orders join fetch error:", error)
    return NextResponse.json({ error: error.message, orders: [] }, { status: 500 })
  }

  return NextResponse.json({ orders: data || [] })
}
