import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

export interface AdminUserCartItem {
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

export interface AdminUserOrder {
  id: string
  order_no: string
  order_name: string | null
  total_count: number
  total_credits: number
  total_price: number
  status: "pending" | "completed" | "cancelled" | "failed"
  created_at: string
  order_items: {
    id: string
    course_name: string
    credits: number
    price: number
    timetable: string | null
  }[]
}

export interface AdminUserRow {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  created_at: string
  last_sign_in_at: string | null
  cart_count: number
  completed_orders_count: number
  total_spent: number
  cart_items: AdminUserCartItem[]
  orders: AdminUserOrder[]
}

export async function getAdminUsersList(): Promise<AdminUserRow[]> {
  const supabase = createAdminClient()

  // 1. auth.users 목록 조회 (관리자 auth API)
  const { data: authData, error: authErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })

  if (authErr) {
    console.error("Fetch auth users error:", authErr)
  }

  const authUsers = authData?.users || []

  // 2. public.users 목록 조회
  const { data: publicUsers, error: publicErr } = await supabase
    .from("users")
    .select("id, email, full_name, avatar_url, created_at, updated_at")

  if (publicErr) {
    console.error("Fetch public users error:", publicErr)
  }

  const publicUsersMap = new Map<string, any>()
  ;(publicUsers || []).forEach((u) => {
    publicUsersMap.set(u.id, u)
  })

  // 3. cart_items 전체 조회 (과목 정보 조인)
  const { data: cartItems, error: cartErr } = await supabase
    .from("cart_items")
    .select(`
      id,
      user_id,
      course_id,
      courses (
        순번,
        교과목명,
        이수구분,
        이수영역,
        담당교수,
        "시간표(교시)",
        "시간표(시간)",
        학점,
        수강가격
      )
    `)

  if (cartErr) {
    console.error("Fetch cart items error:", cartErr)
  }

  const userCartMap = new Map<string, AdminUserCartItem[]>()
  ;(cartItems || []).forEach((item: any) => {
    const list = userCartMap.get(item.user_id) || []
    const course = item.courses
    list.push({
      id: item.id,
      course_id: item.course_id,
      course_name: course?.교과목명 || "과목 정보 없음",
      category: course?.이수구분 || null,
      area: course?.이수영역 || null,
      professor: course?.담당교수 || null,
      timetable: course?.["시간표(교시)"] || course?.["시간표(시간)"] || null,
      credits: Number(course?.학점 || 0),
      price: Number(course?.수강가격 || 0),
    })
    userCartMap.set(item.user_id, list)
  })

  // 4. orders 전체 조회 (order_items 포함)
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
      created_at,
      order_items (
        id,
        course_name,
        credits,
        price,
        timetable
      )
    `)
    .order("created_at", { ascending: false })

  if (ordersErr) {
    console.error("Fetch orders error:", ordersErr)
  }

  const userOrdersMap = new Map<string, AdminUserOrder[]>()
  ;(orders || []).forEach((order: any) => {
    const list = userOrdersMap.get(order.user_id) || []
    list.push({
      id: order.id,
      order_no: order.order_no,
      order_name: order.order_name,
      total_count: order.total_count,
      total_credits: order.total_credits,
      total_price: Number(order.total_price || 0),
      status: order.status,
      created_at: order.created_at,
      order_items: (order.order_items || []).map((oi: any) => ({
        id: oi.id,
        course_name: oi.course_name,
        credits: Number(oi.credits || 0),
        price: Number(oi.price || 0),
        timetable: oi.timetable,
      })),
    })
    userOrdersMap.set(order.user_id, list)
  })

  // 5. 회원 리스트 통합 결합
  // authUsers를 기준으로 하되 publicUsers 정보 병합
  const userList: AdminUserRow[] = authUsers.map((authUser) => {
    const pub = publicUsersMap.get(authUser.id)
    const userCart = userCartMap.get(authUser.id) || []
    const userOrders = userOrdersMap.get(authUser.id) || []

    const completedOrders = userOrders.filter((o) => o.status === "completed")
    const totalSpent = completedOrders.reduce((sum, o) => sum + o.total_price, 0)

    const rawMeta = authUser.user_metadata || {}
    const fullName =
      pub?.full_name ||
      rawMeta.full_name ||
      rawMeta.name ||
      authUser.email?.split("@")[0] ||
      "이름 없음"

    const avatarUrl =
      pub?.avatar_url ||
      rawMeta.avatar_url ||
      rawMeta.picture ||
      null

    return {
      id: authUser.id,
      email: authUser.email || pub?.email || "이메일 없음",
      full_name: fullName,
      avatar_url: avatarUrl,
      created_at: pub?.created_at || authUser.created_at,
      last_sign_in_at: authUser.last_sign_in_at || null,
      cart_count: userCart.length,
      completed_orders_count: completedOrders.length,
      total_spent: totalSpent,
      cart_items: userCart,
      orders: userOrders,
    }
  })

  return userList
}
