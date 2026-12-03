import React from "react"
import { getAdminDashboardData } from "@/lib/admin/dashboard"
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient"

export const metadata = {
  title: "대시보드 - INU 기초교육원 관리자",
  description: "관리자 대시보드 통계 및 최근 주문 현황",
}

// Next.js Server Component: 서버 사이드에서 service_role을 이용해 데이터 조회
export default async function AdminDashboardPage() {
  const dashboardData = await getAdminDashboardData()

  return <AdminDashboardClient data={dashboardData} />
}
