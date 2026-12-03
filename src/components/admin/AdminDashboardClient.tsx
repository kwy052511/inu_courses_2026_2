"use client"

import React from "react"
import Link from "next/link"
import {
  Users,
  UserPlus,
  CreditCard,
  Coins,
  Clock,
  Ban,
  AlertTriangle,
  ShoppingCart,
  Calendar,
  PieChart as PieIcon,
  BarChart as BarIcon,
  ArrowRight,
  TrendingUp,
} from "lucide-react"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { AdminDashboardData, RecentOrderRow } from "@/lib/admin/dashboard"

interface AdminDashboardClientProps {
  data: AdminDashboardData
}

export function AdminDashboardClient({ data }: AdminDashboardClientProps) {
  const { kpi, dailySales, categoryRatios, recentOrders } = data

  const totalCategoryCourses = categoryRatios.reduce((acc, cur) => acc + cur.count, 0)

  // 날짜 포맷 (YYYY.MM.DD HH:mm)
  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return "-"
    const d = new Date(dateStr)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  // 주문 상태 배지 렌더링 (/orders 와 동일한 색상 체계)
  const renderStatusBadge = (status: RecentOrderRow["status"]) => {
    switch (status) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            결제완료
          </span>
        )
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            결제대기
          </span>
        )
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
            취소됨
          </span>
        )
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200/60 dark:border-red-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            결제실패
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-zinc-100 text-zinc-600">
            {status}
          </span>
        )
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 1. 상단 주요 KPI 카드 4개 */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-blue-500" />
          <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            Key Performance Indicators
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 전체 회원 수 */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-5 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-3">
              <span className="text-xs font-semibold">전체 회원 수</span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {kpi.totalUsers.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-zinc-400">명</span>
            </div>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
              시스템에 가입된 학생 계정
            </p>
          </div>

          {/* 오늘 가입자 수 */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-5 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-3">
              <span className="text-xs font-semibold">오늘 가입자 수</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <UserPlus className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                +{kpi.todayUsers.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-zinc-400">명</span>
            </div>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
              오늘 00시 이후 신규 가입
            </p>
          </div>

          {/* 결제완료 주문 수 */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-5 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-3">
              <span className="text-xs font-semibold">결제완료 주문 수</span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {kpi.completedOrdersCount.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-zinc-400">건</span>
            </div>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
              수강신청 확정 및 수납 완료
            </p>
          </div>

          {/* 총 결제금액 */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-5 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-3">
              <span className="text-xs font-semibold">총 결제금액</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 truncate">
                {kpi.totalRevenue.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-zinc-400">원</span>
            </div>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
              누적 완료된 총 수강료 수납액
            </p>
          </div>
        </div>
      </div>

      {/* 2. 보조 상태 카드 4개 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {/* 결제대기 */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">결제대기</p>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              {kpi.pendingOrdersCount.toLocaleString()}건
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        {/* 신청취소 */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">신청취소</p>
            <p className="text-lg font-bold text-zinc-700 dark:text-zinc-300 mt-0.5">
              {kpi.cancelledOrdersCount.toLocaleString()}건
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-zinc-500/10 text-zinc-500 flex items-center justify-center">
            <Ban className="w-4 h-4" />
          </div>
        </div>

        {/* 결제실패 */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">결제실패</p>
            <p className="text-lg font-bold text-red-600 dark:text-red-400 mt-0.5">
              {kpi.failedOrdersCount.toLocaleString()}건
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>

        {/* 현재 장바구니 담김 */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">장바구니 담김</p>
            <p className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-0.5">
              {kpi.cartItemsCount.toLocaleString()}개
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <ShoppingCart className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 3. Recharts 시각화 차트 2개 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 최근 14일 일별 결제금액 막대 차트 (8/12) */}
        <div className="lg:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <BarIcon className="w-4 h-4 text-blue-500" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                최근 14일 일별 결제금액
              </h3>
            </div>
            <span className="text-xs text-zinc-400 dark:text-zinc-500">
              단위: 원
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySales} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#888888" }}
                  axisLine={{ stroke: "#e5e7eb" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#888888" }}
                  axisLine={{ stroke: "#e5e7eb" }}
                  tickLine={false}
                  tickFormatter={(val) =>
                    val >= 10000 ? `${(val / 10000).toLocaleString()}만` : val.toLocaleString()
                  }
                />
                <Tooltip
                  cursor={{ fill: "rgba(59, 130, 246, 0.05)" }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload as any
                      return (
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-3 shadow-lg text-xs space-y-1">
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.displayDate} ({label})
                          </p>
                          <p className="text-blue-600 dark:text-blue-400 font-bold">
                            결제금액: {Number(item.amount).toLocaleString()}원
                          </p>
                          <p className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                            완료 주문: {item.orderCount}건
                          </p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Bar
                  dataKey="amount"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 이수구분별 결제 과목 수 비율 도넛 차트 (4/12) */}
        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                이수구분별 결제 과목 비율
              </h3>
            </div>
            <span className="text-xs text-zinc-400 dark:text-zinc-500">
              총 {totalCategoryCourses}과목
            </span>
          </div>

          <div className="h-72 w-full flex items-center justify-center">
            {totalCategoryCourses > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryRatios.filter((c) => c.count > 0)}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {categoryRatios.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const item = payload[0].payload as any
                        const percent = ((item.count / totalCategoryCourses) * 100).toFixed(1)
                        return (
                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 shadow-lg text-xs space-y-0.5">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.name}
                            </p>
                            <p className="font-bold text-zinc-700 dark:text-zinc-200">
                              {item.count}과목 ({percent}%)
                            </p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(value) => (
                      <span className="text-xs text-zinc-600 dark:text-zinc-300 ml-1">
                        {value}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-zinc-400 text-xs py-10">
                결제 완료된 과목 내역이 없습니다.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. 최근 주문 5건 테이블 */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-500" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              최근 주문 내역 (5건)
            </h3>
          </div>

          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <span>주문·결제 전체보기</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 text-zinc-400 font-semibold">
                <th className="py-3 px-3">주문번호</th>
                <th className="py-3 px-3">사용자 이메일</th>
                <th className="py-3 px-3 text-center">과목 수</th>
                <th className="py-3 px-3 text-right">금액</th>
                <th className="py-3 px-3 text-center">상태</th>
                <th className="py-3 px-3 text-right">주문일시</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {recentOrders.length > 0 ? (
                recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    {/* 주문번호 */}
                    <td className="py-3 px-3 font-mono font-medium text-zinc-900 dark:text-zinc-100">
                      {order.order_no}
                    </td>

                    {/* 사용자 이메일 */}
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400">
                      {order.user_email}
                    </td>

                    {/* 과목 수 */}
                    <td className="py-3 px-3 text-center font-semibold text-zinc-800 dark:text-zinc-200">
                      {order.total_count}개
                    </td>

                    {/* 금액 */}
                    <td className="py-3 px-3 text-right font-bold text-blue-600 dark:text-blue-400">
                      {order.total_price.toLocaleString()}원
                    </td>

                    {/* 상태 배지 */}
                    <td className="py-3 px-3 text-center">
                      {renderStatusBadge(order.status)}
                    </td>

                    {/* 주문일시 */}
                    <td className="py-3 px-3 text-right font-mono text-zinc-500 dark:text-zinc-400 text-[11px]">
                      {formatDateTime(order.created_at)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-400">
                    최근 주문 내역이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
