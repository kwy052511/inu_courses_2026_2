import React from "react"
import { getAdminOrdersList } from "@/lib/admin/orders"
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient"

export const metadata = {
  title: "주문·결제 관리 - INU 기초교육원 관리자",
  description: "전체 주문 목록 및 결제 승인/취소 관리",
}

// Next.js Server Component: 서버 사이드에서 service_role을 사용하여 전체 주문 및 order_items 조회
export default async function AdminOrdersPage() {
  const orders = await getAdminOrdersList()

  return <AdminOrdersClient initialOrders={orders} />
}
