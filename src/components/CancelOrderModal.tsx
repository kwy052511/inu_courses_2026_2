"use client"

import React, { useEffect, useState } from "react"
import { X, AlertTriangle, Loader2 } from "lucide-react"

interface CancelOrderModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (reason: string) => Promise<void>
  orderNo: string
  totalPrice: number
  hasPaymentKey: boolean
  isSubmitting: boolean
}

export function CancelOrderModal({
  isOpen,
  onClose,
  onConfirm,
  orderNo,
  totalPrice,
  hasPaymentKey,
  isSubmitting,
}: CancelOrderModalProps) {
  const [reason, setReason] = useState<string>("단순 변심 / 수강 일정 변경")

  useEffect(() => {
    if (isOpen) {
      setReason("단순 변심 / 수강 일정 변경")
    }
  }, [isOpen])

  // ESC 키 닫기
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [isOpen, onClose, isSubmitting])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onConfirm(reason.trim() || "사용자 요청에 의한 취소")
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      {/* 배경 오버레이 */}
      <div
        onClick={() => {
          if (!isSubmitting) onClose()
        }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* 모달 본체 */}
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#282828]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
              <AlertTriangle className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                수강신청 {hasPaymentKey ? "및 결제 취소" : "취소"}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                주문번호: {orderNo}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-30 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 폼 바디 */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {hasPaymentKey ? (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-semibold text-xs text-amber-800 dark:text-amber-300">
                토스페이먼츠 결제 취소 안내
              </p>
              <p className="text-[11px] text-amber-700/90 dark:text-amber-300/80 leading-relaxed">
                확인 시 토스페이먼츠 결제 승인이 취소되며 결제 금액(
                <strong className="font-bold text-amber-900 dark:text-amber-100">
                  {totalPrice.toLocaleString()}원
                </strong>
                )이 환불 처리됩니다.
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300">
              수강신청 취소 후 목록에서 &apos;취소됨&apos; 상태로 표시되며, 언제든 장바구니에 다시 담으실 수 있습니다.
            </div>
          )}

          {/* 취소 사유 입력 */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-zinc-700 dark:text-zinc-300">
              취소 사유 선택 및 입력
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#282828] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="단순 변심 / 수강 일정 변경">단순 변심 / 수강 일정 변경</option>
              <option value="타 교과목 중복 및 강의 시간 충돌">타 교과목 중복 및 강의 시간 충돌</option>
              <option value="결제 수단 및 금액 재결제">결제 수단 및 금액 재결제</option>
              <option value="기타 사유">기타 사유 직접 입력</option>
            </select>

            {reason === "기타 사유" && (
              <textarea
                rows={2}
                placeholder="구체적인 취소 사유를 입력해 주세요."
                onChange={(e) => setReason(e.target.value)}
                disabled={isSubmitting}
                className="w-full mt-2 p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#282828] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500 placeholder-zinc-400"
              />
            )}
          </div>

          {/* 모달 하단 버튼 */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
            >
              닫기
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.99] text-white text-xs font-semibold shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>취소 처리 중...</span>
                </>
              ) : (
                <span>신청 취소 확정</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
