import React from "react"
import { getAdminUsersList } from "@/lib/admin/users"
import { AdminUsersClient } from "@/components/admin/AdminUsersClient"

export const metadata = {
  title: "회원 관리 - INU 기초교육원 관리자",
  description: "회원 목록 및 상세 수강신청 정보 조회",
}

// Next.js Server Component: 서버 사이드에서 service_role을 사용하여 회원 목록과 주문/장바구니 집계 조회
export default async function AdminUsersPage() {
  const users = await getAdminUsersList()

  return <AdminUsersClient initialUsers={users} />
}
