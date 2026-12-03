"use client"

import React, { useEffect } from "react"
import {
  X,
  CreditCard,
  BookOpen,
  Calendar,
  Clock,
  ShieldCheck,
  AlertCircle,
  Ban,
  ReceiptText,
} from "lucide-react"
import { AdminOrderFullRow } from "@/lib/admin/orders"

interface AdminOrderDetailModalProps {
  order: AdminOrderFullRow | null
  isOpen: boolean
  onClose: () => void
}

export function AdminOrderDetailModal({
  order,
  isOpen,
  onClose,
}: AdminOrderDetailModalProps) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [isOpen, onClose])

  if (!isOpen || !order) return null

  // payment_key 마스킹 함수 (예: tosspay_1234****abcd)
  const maskPaymentKey = (key: string | null) => {
    if (!key) return "결제키 없음"
    if (key.length <= 10) return key
    const prefix = key.slice(0, 6)
    const suffix = key.slice(-4)
    return `${prefix}****${suffix}`
  }

  // 날짜 포맷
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] text-zinc-900 dark:text-zinc-100 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 헤더 */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  주문 상세 정보
                </h3>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900/40">
                  {order.order_no}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                신청자: {order.user_name} ({order.user_email})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. 결제 & 취소 정보 카드 */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#252525] p-4 text-xs space-y-2.5">
            <h4 className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 pb-2 border-b border-zinc-200/60 dark:border-zinc-700/60">
              <CreditCard className="w-4 h-4 text-blue-500" />
              <span>결제 및 승인 정보</span>
            </h4>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <div>
                <span className="text-zinc-400 block text-[11px]">결제수단</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {order.payment_method || "수납 대기 / 미지정"}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">총 결제금액</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">
                  {order.total_price.toLocaleString()}원 ({order.total_credits}학점)
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">결제키 (payment_key 일부 마스킹)</span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">
                  {maskPaymentKey(order.payment_key)}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">결제완료 일시</span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">
                  {formatDateTime(order.paid_at)}
                </span>
              </div>

              {order.status === "cancelled" && (
                <div className="col-span-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 text-red-600 dark:text-red-400">
                  <span className="font-bold block text-[11px]">취소 사유 및 일시</span>
                  <p className="mt-0.5 font-medium">
                    {order.cancel_reason || "사유 미입력"} ({formatDateTime(order.cancelled_at)})
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 2. 교과목 스냅샷 표 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-500" />
                <span>주문 교과목 스냅샷 ({order.order_items.length}과목)</span>
              </h4>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] text-zinc-500 dark:text-zinc-400 font-semibold">
                      <th className="py-2.5 px-3">이수구분</th>
                      <th className="py-2.5 px-3">이수영역</th>
                      <th className="py-2.5 px-3">교과목명</th>
                      <th className="py-2.5 px-3">담당교수</th>
                      <th className="py-2.5 px-3">시간표</th>
                      <th className="py-2.5 px-3 text-center">학점</th>
                      <th className="py-2.5 px-3 text-right">수강가격</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {order.order_items.map((it) => {
                      const cleanSchedule = (it.timetable || "시간표 미정")
                        .replace(/^\[|\]$/g, "")
                        .trim()

                      return (
                        <tr key={it.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                              {it.category || "-"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                            {it.area || "-"}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100">
                            {it.course_name}
                          </td>
                          <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                            {it.professor || "미지정"}
                          </td>
                          <td className="py-2.5 px-3 text-zinc-500 font-mono text-[11px]">
                            {cleanSchedule}
                          </td>
                          <td className="py-2.5 px-3 text-center font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                            {it.credits}학점
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                            {it.price.toLocaleString()}원
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* 모달 푸터 */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end bg-zinc-50 dark:bg-[#1c1c1c]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 transition-colors shadow-sm"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
