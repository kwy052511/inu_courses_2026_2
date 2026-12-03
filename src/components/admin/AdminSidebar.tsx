"use client"

import React, { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  BarChart3,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  Loader2,
} from "lucide-react"

export const ADMIN_MENU_ITEMS = [
  {
    name: "대시보드",
    href: "/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    name: "회원 관리",
    href: "/admin/users",
    icon: Users,
    exact: false,
  },
  {
    name: "주문·결제 관리",
    href: "/admin/orders",
    icon: CreditCard,
    exact: false,
  },
  {
    name: "교과목 관리",
    href: "/admin/courses",
    icon: BookOpen,
    exact: false,
  },
  {
    name: "장바구니 통계",
    href: "/admin/stats",
    icon: BarChart3,
    exact: false,
  },
]

export function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
      })
      router.replace("/")
      router.refresh()
    } catch (err) {
      console.error("Logout exception:", err)
      router.replace("/")
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-screen min-h-screen bg-[#242424] text-zinc-200 border-r border-[#333333] select-none font-sans sticky top-0">
      {/* 1. Header / Brand */}
      <div className="p-4 border-b border-[#333333]">
        <Link
          href="/admin"
          className="flex items-center gap-2.5 group cursor-pointer transition-opacity hover:opacity-85"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-500/25 transition-colors">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold tracking-tight text-white leading-tight group-hover:text-blue-400 transition-colors">
              INU 기초교육원
            </h1>
            <p className="text-[11px] text-zinc-400 font-medium">관리자 시스템</p>
          </div>
        </Link>
      </div>

      {/* 2. Menu Navigation List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        <div className="px-2 pt-1 pb-1">
          <span className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
            Admin Menu
          </span>
        </div>

        {ADMIN_MENU_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)

          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                isActive
                  ? "bg-zinc-100 text-zinc-900 font-bold shadow-sm"
                  : "text-zinc-300 hover:text-white hover:bg-[#2f2f2f]"
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${
                  isActive ? "text-blue-600" : "text-zinc-400"
                }`}
              />
              <span className="truncate">{item.name}</span>
            </Link>
          )
        })}
      </div>

      {/* 3. Footer / 하단 동작 버튼들 */}
      <div className="p-3 border-t border-[#333333] space-y-1 bg-[#202020]">
        {/* 서비스로 돌아가기 (메인) */}
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-[#2b2b2b] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-zinc-400" />
          <span>서비스로 돌아가기</span>
        </Link>

        {/* 관리자 로그아웃 */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {isLoggingOut ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogOut className="w-4 h-4 text-red-400" />
          )}
          <span>관리자 로그아웃</span>
        </button>
      </div>
    </aside>
  )
}
