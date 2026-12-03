import React from "react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { AdminHeader } from "@/components/admin/AdminHeader"

export const metadata = {
  title: "관리자 시스템 - INU 기초교육원",
  description: "INU 기초교육원 관리자 전용 시스템",
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#181818] text-zinc-900 dark:text-zinc-100 font-sans">
      {/* 1. 좌측 관리자 전용 사이드바 */}
      <AdminSidebar />

      {/* 2. 우측 메인 콘텐츠 영역 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        {/* 상단 관리자 헤더 */}
        <AdminHeader />

        {/* 본문 콘텐츠 */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto pb-20">
          {children}
        </main>
      </div>
    </div>
  )
}
