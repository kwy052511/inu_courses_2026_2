"use client"

import React from "react"
import { usePathname } from "next/navigation"
import { ADMIN_MENU_ITEMS } from "./AdminSidebar"
import { ShieldCheck } from "lucide-react"

export function AdminHeader() {
  const pathname = usePathname()

  const currentItem = ADMIN_MENU_ITEMS.find((item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  )

  const currentTitle = currentItem ? currentItem.name : "관리자 시스템"

  return (
    <header className="w-full bg-white dark:bg-[#202020] border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 sticky top-0 z-20 backdrop-blur-md bg-white/95 dark:bg-[#202020]/95">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              INU 기초교육원 관리자
            </span>
            <span className="text-zinc-300 dark:text-zinc-600">/</span>
            <h1 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              {currentTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            관리자 인증됨
          </span>
        </div>
      </div>
    </header>
  )
}
