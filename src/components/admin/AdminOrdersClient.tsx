"use client"

import React, { useState, useMemo } from "react"
import {
  CreditCard,
  Search,
  Filter,
  Calendar,
  Download,
  Trash2,
  Ban,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import { AdminOrderFullRow } from "@/lib/admin/orders"
import { AdminOrderDetailModal } from "./AdminOrderDetailModal"
import { AdminCancelOrderModal } from "./AdminCancelOrderModal"

interface AdminOrdersClientProps {
  initialOrders: AdminOrderFullRow[]
}

type StatusFilter = "all" | "pending" | "completed" | "cancelled" | "failed"

export function AdminOrdersClient({ initialOrders }: AdminOrdersClientProps) {
  const [orders, setOrders] = useState<AdminOrderFullRow[]>(initialOrders)

  // 필터 상태
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [startDate, setStartDate] = useState<string>("")
  const [endDate, setEndDate] = useState<string>("")
  const [searchTerm, setSearchTerm] = useState<string>("")

  // 페이지네이션
  const [currentPage, setCurrentPage] = useState<number>(1)
  const pageSize = 20

  // 모달 상태
  const [selectedDetailOrder, setSelectedDetailOrder] = useState<AdminOrderFullRow | null>(null)
  const [selectedCancelOrder, setSelectedCancelOrder] = useState<AdminOrderFullRow | null>(null)
  const [isSubmittingCancel, setIsSubmittingCancel] = useState<boolean>(false)
  const [isCleaningPending, setIsCleaningPending] = useState<boolean>(false)

  // 1. 다중 필터링 (상태, 기간, 주문번호/이메일)
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1) 상태 필터
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false
      }

      // 2) 기간 필터 (주문 생성일 기준 YYYY-MM-DD)
      const orderDate = order.created_at.slice(0, 10)
      if (startDate && orderDate < startDate) {
        return false
      }
      if (endDate && orderDate > endDate) {
        return false
      }

      // 3) 검색어 (주문번호 또는 사용자 이메일)
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase()
        const matchNo = order.order_no.toLowerCase().includes(term)
        const matchEmail = order.user_email.toLowerCase().includes(term)
        if (!matchNo && !matchEmail) return false
      }

      return true
    })
  }, [orders, statusFilter, startDate, endDate, searchTerm])

  // 2. 페이지네이션
  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1
  const validPage = Math.min(Math.max(1, currentPage), totalPages)

  const paginatedOrders = useMemo(() => {
    const start = (validPage - 1) * pageSize
    return filteredOrders.slice(start, start + pageSize)
  }, [filteredOrders, validPage, pageSize])

  // 날짜 포맷 (YYYY.MM.DD HH:mm)
  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return "-"
    const d = new Date(dateStr)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  // 상태 배지 렌더링
  const renderStatusBadge = (status: AdminOrderFullRow["status"]) => {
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
        return <span>{status}</span>
    }
  }

  // 3. 관리자 직권 취소 처리
  const handleConfirmCancel = async (reason: string) => {
    if (!selectedCancelOrder) return
    setIsSubmittingCancel(true)

    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedCancelOrder.order_no)}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cancelReason: reason }),
        }
      )

      const data = await res.json()

      if (!res.ok || !data.success) {
        alert("취소 처리 실패: " + (data.message || "오류가 발생했습니다."))
        setIsSubmittingCancel(false)
        return
      }

      // 로컬 상태 갱신
      setOrders((prev) =>
        prev.map((o) =>
          o.order_no === selectedCancelOrder.order_no
            ? {
                ...o,
                status: "cancelled",
                cancelled_at: new Date().toISOString(),
                cancel_reason: data.cancelReason,
              }
            : o
        )
      )

      alert(`주문 [${selectedCancelOrder.order_no}] 관리자 직권 취소가 완료되었습니다.`)
      setSelectedCancelOrder(null)
    } catch (err: any) {
      console.error("Admin cancel order exception:", err)
      alert("서버 통신 중 오류가 발생했습니다.")
    } finally {
      setIsSubmittingCancel(false)
    }
  }

  // 4. 30분 초과 결제대기 주문 일괄 정리
  const handleCleanupPending = async () => {
    const confirmed = window.confirm(
      "생성된 지 30분이 지난 모든 '결제대기(pending)' 주문을 일괄 'failed(결제실패)'로 정리하시겠습니까?"
    )
    if (!confirmed) return

    setIsCleaningPending(true)
    try {
      const res = await fetch("/api/admin/orders/cleanup-pending", {
        method: "POST",
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        alert("대기 주문 정리 실패: " + (data.message || "오류가 발생했습니다."))
        setIsCleaningPending(false)
        return
      }

      const cleanedIds = new Set((data.cleanedOrders || []).map((o: any) => o.id))

      setOrders((prev) =>
        prev.map((o) =>
          cleanedIds.has(o.id)
            ? {
                ...o,
                status: "failed",
                cancel_reason: "[시스템] 30분 결제 대기시간 초과 자동 만료",
              }
            : o
        )
      )

      alert(data.message || "정리가 완료되었습니다.")
    } catch (err: any) {
      console.error("Cleanup exception:", err)
      alert("정리 작업 처리 중 오류가 발생했습니다.")
    } finally {
      setIsCleaningPending(false)
    }
  }

  // 5. CSV 다운로드 (현재 필터 결과)
  const handleDownloadCSV = () => {
    if (filteredOrders.length === 0) {
      alert("다운로드할 주문 데이터가 없습니다.")
      return
    }

    const headers = [
      "주문번호",
      "사용자이메일",
      "사용자이름",
      "주문명",
      "과목수",
      "총학점",
      "결제금액",
      "결제수단",
      "상태",
      "주문일시",
      "결제일시",
      "취소사유",
    ]

    const rows = filteredOrders.map((o) => [
      `"${o.order_no}"`,
      `"${o.user_email}"`,
      `"${o.user_name}"`,
      `"${o.order_name || ""}"`,
      o.total_count,
      o.total_credits,
      o.total_price,
      `"${o.payment_method || ""}"`,
      `"${o.status}"`,
      `"${formatDateTime(o.created_at)}"`,
      `"${formatDateTime(o.paid_at)}"`,
      `"${(o.cancel_reason || "").replace(/"/g, '""')}"`,
    ])

    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute(
      "download",
      `inu_orders_${new Date().toISOString().slice(0, 10)}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. 상단 타이틀 및 상단 액션 버튼 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                주문·결제 관리
              </h2>
              <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                총 {filteredOrders.length}건
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              전체 수강신청 주문 및 토스 결제 승인 내역을 관리하고 직권 취소할 수 있습니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 대기 주문 정리 버튼 */}
          <button
            type="button"
            onClick={handleCleanupPending}
            disabled={isCleaningPending}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200/80 dark:border-amber-800/60 transition-colors disabled:opacity-40 cursor-pointer shadow-2xs"
            title="30분 초과된 pending 주문 일괄 failed 처리"
          >
            {isCleaningPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>대기 주문 정리</span>
          </button>

          {/* CSV 다운로드 버튼 */}
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV 다운로드</span>
          </button>
        </div>
      </div>

      {/* 2. 필터 컨트롤 바 (상태, 기간, 검색어) */}
      <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* 상태 탭 필터 */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 text-xs">
            {(
              [
                { key: "all", label: "전체" },
                { key: "completed", label: "결제완료" },
                { key: "pending", label: "결제대기" },
                { key: "cancelled", label: "취소됨" },
                { key: "failed", label: "결제실패" },
              ] as { key: StatusFilter; label: string }[]
            ).map((tab) => {
              const active = statusFilter === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key)
                    setCurrentPage(1)
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm"
                      : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* 기간 필터 + 검색창 */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 기간 (시작일 ~ 종료일) */}
            <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-[#181818] px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs">
              <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  setCurrentPage(1)
                }}
                className="bg-transparent text-zinc-800 dark:text-zinc-200 focus:outline-none text-[11px]"
              />
              <span className="text-zinc-400">~</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value)
                  setCurrentPage(1)
                }}
                className="bg-transparent text-zinc-800 dark:text-zinc-200 focus:outline-none text-[11px]"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("")
                    setEndDate("")
                    setCurrentPage(1)
                  }}
                  className="text-[10px] text-zinc-400 hover:text-red-500 ml-1 cursor-pointer"
                >
                  초기화
                </button>
              )}
            </div>

            {/* 검색창 */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="주문번호 또는 이메일 검색..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181818] text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. 주문 목록 테이블 */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] text-zinc-500 dark:text-zinc-400 font-semibold">
                <th className="py-3.5 px-4 font-mono">주문번호</th>
                <th className="py-3.5 px-3">사용자</th>
                <th className="py-3.5 px-3">주문명</th>
                <th className="py-3.5 px-3 text-center">과목 수</th>
                <th className="py-3.5 px-3 text-center">총 학점</th>
                <th className="py-3.5 px-3 text-right">결제금액</th>
                <th className="py-3.5 px-3">결제수단</th>
                <th className="py-3.5 px-3 text-center">상태</th>
                <th className="py-3.5 px-3">주문일시</th>
                <th className="py-3.5 px-3">결제일시</th>
                <th className="py-3.5 px-4 text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {paginatedOrders.length > 0 ? (
                paginatedOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    {/* 주문번호 */}
                    <td className="py-3.5 px-4 font-mono font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      {order.order_no}
                    </td>

                    {/* 사용자 */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {order.user_name}
                      </div>
                      <div className="text-[11px] text-zinc-400 font-mono">
                        {order.user_email}
                      </div>
                    </td>

                    {/* 주문명 */}
                    <td className="py-3.5 px-3 text-zinc-700 dark:text-zinc-300 max-w-[160px] truncate" title={order.order_name || ""}>
                      {order.order_name || `${order.order_items[0]?.course_name || "교과목"} 외`}
                    </td>

                    {/* 과목 수 */}
                    <td className="py-3.5 px-3 text-center font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                      {order.total_count}개
                    </td>

                    {/* 총 학점 */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded text-[11px] bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
                        {order.total_credits}학점
                      </span>
                    </td>

                    {/* 결제금액 */}
                    <td className="py-3.5 px-3 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {order.total_price.toLocaleString()}원
                    </td>

                    {/* 결제수단 */}
                    <td className="py-3.5 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                      {order.payment_method || "-"}
                    </td>

                    {/* 상태 배지 */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      {renderStatusBadge(order.status)}
                    </td>

                    {/* 주문일시 */}
                    <td className="py-3.5 px-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {formatDateTime(order.created_at)}
                    </td>

                    {/* 결제일시 */}
                    <td className="py-3.5 px-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {formatDateTime(order.paid_at)}
                    </td>

                    {/* 관리 버튼들 */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDetailOrder(order)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                        >
                          상세보기
                        </button>

                        {order.status === "completed" && (
                          <button
                            type="button"
                            onClick={() => setSelectedCancelOrder(order)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/50 border border-red-200/60 dark:border-red-900/40 transition-colors cursor-pointer"
                          >
                            관리자 취소
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-zinc-400 text-xs">
                    조건에 해당하는 주문 내역이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 페이지네이션 바 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#232323] text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              전체 {filteredOrders.length}건 중 {(validPage - 1) * pageSize + 1}-
              {Math.min(validPage * pageSize, filteredOrders.length)}건 표시
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={validPage === 1}
                aria-label="첫 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={validPage === 1}
                aria-label="이전 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <span className="px-3 font-semibold text-zinc-800 dark:text-zinc-200">
                {validPage} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={validPage === totalPages}
                aria-label="다음 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={validPage === totalPages}
                aria-label="마지막 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. 주문 상세 모달 */}
      <AdminOrderDetailModal
        order={selectedDetailOrder}
        isOpen={selectedDetailOrder !== null}
        onClose={() => setSelectedDetailOrder(null)}
      />

      {/* 6. 관리자 취소 확인 모달 */}
      <AdminCancelOrderModal
        isOpen={selectedCancelOrder !== null}
        onClose={() => setSelectedCancelOrder(null)}
        onConfirm={handleConfirmCancel}
        orderNo={selectedCancelOrder?.order_no || ""}
        totalPrice={selectedCancelOrder?.total_price || 0}
        hasPaymentKey={Boolean(selectedCancelOrder?.payment_key)}
        isSubmitting={isSubmittingCancel}
      />
    </div>
  )
}
