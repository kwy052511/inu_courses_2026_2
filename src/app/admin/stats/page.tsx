import React from "react"
import { BarChart3 } from "lucide-react"

export const metadata = {
  title: "장바구니 통계 - INU 기초교육원 관리자",
}

export default function AdminStatsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex items-center gap-3 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <BarChart3 className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            장바구니 통계
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            인기 담긴 과목 및 학생 관심도 통계를 분석합니다.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-12 text-center shadow-sm">
        <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          장바구니 통계
        </p>
        <p className="text-xs text-zinc-400 mt-1">
          실시간 장바구니 담김 횟수 및 학점 분석 차트가 배치될 예정입니다.
        </p>
      </div>
    </div>
  )
}
