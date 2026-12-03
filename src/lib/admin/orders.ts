import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

export interface AdminOrderItemSnapshot {
  id: string
  course_id: number
  course_name: string
  category: string | null
  area: string | null
  professor: string | null
  timetable: string | null
  credits: number
  price: number
}

export interface AdminOrderFullRow {
  id: string
  order_no: string
  order_name: string | null
  user_id: string
  user_email: string
  user_name: string
  total_count: number
  total_credits: number
  total_price: number
  status: "pending" | "completed" | "cancelled" | "failed"
  payment_key: string | null
  payment_method: string | null
  paid_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
  order_items: AdminOrderItemSnapshot[]
}

export async function getAdminOrdersList(): Promise<AdminOrderFullRow[]> {
  const supabase = createAdminClient()

  // 1. users 매핑용 조회 (public.users)
  const { data: users, error: usersErr } = await supabase
    .from("users")
    .select("id, email, full_name")

  if (usersErr) {
    console.error("Fetch users error in orders:", usersErr)
  }

  const userMap = new Map<string, { email: string; name: string }>()
  ;(users || []).forEach((u) => {
    userMap.set(u.id, {
      email: u.email || "이메일 없음",
      name: u.full_name || u.email?.split("@")[0] || "사용자",
    })
  })

  // 2. 전체 주문과 order_items 조회
  const { data: orders, error: ordersErr } = await supabase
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
        course_id,
        course_name,
        category,
        area,
        professor,
        timetable,
        credits,
        price
      )
    `)
    .order("created_at", { ascending: false })

  if (ordersErr) {
    console.error("Fetch admin orders error:", ordersErr)
  }

  const orderRows: AdminOrderFullRow[] = (orders || []).map((o: any) => {
    const userInfo = userMap.get(o.user_id) || {
      email: "알 수 없는 사용자",
      name: "미상",
    }

    const items: AdminOrderItemSnapshot[] = (o.order_items || []).map((it: any) => ({
      id: it.id,
      course_id: it.course_id,
      course_name: it.course_name,
      category: it.category || null,
      area: it.area || null,
      professor: it.professor || null,
      timetable: it.timetable || null,
      credits: Number(it.credits || 0),
      price: Number(it.price || 0),
    }))

    return {
      id: o.id,
      order_no: o.order_no,
      order_name: o.order_name,
      user_id: o.user_id,
      user_email: userInfo.email,
      user_name: userInfo.name,
      total_count: o.total_count,
      total_credits: o.total_credits,
      total_price: Number(o.total_price || 0),
      status: o.status,
      payment_key: o.payment_key,
      payment_method: o.payment_method,
      paid_at: o.paid_at,
      cancelled_at: o.cancelled_at,
      cancel_reason: o.cancel_reason,
      created_at: o.created_at,
      order_items: items,
    }
  })

  return orderRows
}
