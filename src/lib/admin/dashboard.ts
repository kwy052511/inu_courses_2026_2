import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

export interface DashboardKPIData {
  totalUsers: number
  todayUsers: number
  completedOrdersCount: number
  totalRevenue: number
  pendingOrdersCount: number
  cancelledOrdersCount: number
  failedOrdersCount: number
  cartItemsCount: number
}

export interface DailySalesData {
  date: string // "MM.DD"
  displayDate: string // "YYYY-MM-DD"
  amount: number
  orderCount: number
}

export interface CategoryRatioData {
  name: string
  count: number
  color: string
}

export interface RecentOrderRow {
  id: string
  order_no: string
  user_email: string
  total_count: number
  total_price: number
  status: "pending" | "completed" | "cancelled" | "failed"
  created_at: string
}

export interface AdminDashboardData {
  kpi: DashboardKPIData
  dailySales: DailySalesData[]
  categoryRatios: CategoryRatioData[]
  recentOrders: RecentOrderRow[]
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const supabase = createAdminClient()

  // 1. 전체 회원 및 오늘 가입자 수 조회 (public.users)
  const { data: users, error: usersErr } = await supabase
    .from("users")
    .select("id, email, created_at")

  if (usersErr) {
    console.error("Fetch users error:", usersErr)
  }

  const allUsers = users || []
  const totalUsers = allUsers.length

  // 오늘 00:00:00 이후 가입자
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayIso = today.toISOString()
  const todayUsers = allUsers.filter((u) => u.created_at >= todayIso).length

  // 유저 매핑 맵 (user_id -> email)
  const userEmailMap = new Map<string, string>()
  allUsers.forEach((u) => {
    userEmailMap.set(u.id, u.email)
  })

  // 2. 전체 주문 데이터 조회
  const { data: orders, error: ordersErr } = await supabase
    .from("orders")
    .select("id, order_no, user_id, total_count, total_credits, total_price, status, created_at, paid_at")
    .order("created_at", { ascending: false })

  if (ordersErr) {
    console.error("Fetch orders error:", ordersErr)
  }

  const allOrders = orders || []

  // 상태별 집계
  let completedOrdersCount = 0
  let totalRevenue = 0
  let pendingOrdersCount = 0
  let cancelledOrdersCount = 0
  let failedOrdersCount = 0

  allOrders.forEach((o) => {
    if (o.status === "completed") {
      completedOrdersCount++
      totalRevenue += Number(o.total_price || 0)
    } else if (o.status === "pending") {
      pendingOrdersCount++
    } else if (o.status === "cancelled") {
      cancelledOrdersCount++
    } else if (o.status === "failed") {
      failedOrdersCount++
    }
  })

  // 3. 현재 장바구니에 담긴 과목 총 수 (cart_items count)
  const { count: cartItemsCount, error: cartErr } = await supabase
    .from("cart_items")
    .select("*", { count: "exact", head: true })

  if (cartErr) {
    console.error("Fetch cart_items count error:", cartErr)
  }

  // 4. 최근 14일 일별 결제금액 (completed 주문 기준)
  // 오늘 포함 과거 14일 날짜 슬롯 생성 (0원 기본값)
  const dateMap = new Map<string, { amount: number; count: number }>()
  const days: { dateStr: string; displayShort: string }[] = []

  for (let i = 13; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const dateStr = `${yyyy}-${mm}-${dd}`
    const displayShort = `${Number(mm)}.${Number(dd)}`
    days.push({ dateStr, displayShort })
    dateMap.set(dateStr, { amount: 0, count: 0 })
  }

  allOrders.forEach((o) => {
    if (o.status === "completed") {
      const orderDate = (o.paid_at || o.created_at || "").slice(0, 10)
      if (dateMap.has(orderDate)) {
        const current = dateMap.get(orderDate)!
        current.amount += Number(o.total_price || 0)
        current.count += 1
      }
    }
  })

  const dailySales: DailySalesData[] = days.map((d) => ({
    date: d.displayShort,
    displayDate: d.dateStr,
    amount: dateMap.get(d.dateStr)?.amount || 0,
    orderCount: dateMap.get(d.dateStr)?.count || 0,
  }))

  // 5. 이수구분별(기초·핵심·심화교양) 결제 과목 수 비율
  // completed 상태 주문들의 order_items category 집계
  const completedOrderIds = allOrders.filter((o) => o.status === "completed").map((o) => o.id)

  let basicCount = 0 // 기초교양
  let coreCount = 0 // 핵심교양
  let advancedCount = 0 // 심화교양
  let otherCount = 0 // 기타

  if (completedOrderIds.length > 0) {
    const { data: orderItems, error: itemsErr } = await supabase
      .from("order_items")
      .select("category")
      .in("order_id", completedOrderIds)

    if (itemsErr) {
      console.error("Fetch order_items error:", itemsErr)
    }

    ;(orderItems || []).forEach((item) => {
      const cat = (item.category || "").trim()
      if (cat.includes("기초")) {
        basicCount++
      } else if (cat.includes("핵심")) {
        coreCount++
      } else if (cat.includes("심화")) {
        advancedCount++
      } else {
        otherCount++
      }
    })
  }

  const categoryRatios: CategoryRatioData[] = [
    { name: "기초교양", count: basicCount, color: "#3b82f6" }, // blue-500
    { name: "핵심교양", count: coreCount, color: "#10b981" }, // emerald-500
    { name: "심화교양", count: advancedCount, color: "#8b5cf6" }, // violet-500
  ]
  if (otherCount > 0) {
    categoryRatios.push({ name: "기타", count: otherCount, color: "#9ca3af" })
  }

  // 6. 최근 주문 5건
  const recentOrders: RecentOrderRow[] = allOrders.slice(0, 5).map((o) => ({
    id: o.id,
    order_no: o.order_no,
    user_email: userEmailMap.get(o.user_id) || "알 수 없는 사용자",
    total_count: o.total_count,
    total_price: Number(o.total_price || 0),
    status: o.status as "pending" | "completed" | "cancelled" | "failed",
    created_at: o.created_at,
  }))

  return {
    kpi: {
      totalUsers,
      todayUsers,
      completedOrdersCount,
      totalRevenue,
      pendingOrdersCount,
      cancelledOrdersCount,
      failedOrdersCount,
      cartItemsCount: cartItemsCount || 0,
    },
    dailySales,
    categoryRatios,
    recentOrders,
  }
}
