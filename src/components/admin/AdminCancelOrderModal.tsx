"use client"

import React, { useEffect, useState } from "react"
import { X, Ban, AlertCircle, Loader2 } from "lucide-react"

interface AdminCancelOrderModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (reason: string) => Promise<void>
  orderNo: string
  totalPrice: number
  hasPaymentKey: boolean
  isSubmitting: boolean
}

export function AdminCancelOrderModal({
  isOpen,
  onClose,
  onConfirm,
  orderNo,
  totalPrice,
  hasPaymentKey,
  isSubmitting,
}: AdminCancelOrderModalProps) {
  const [reason, setReason] = useState("수강 정원 마감 및 관리자 직권 취소")

  useEffect(() => {
    if (!isOpen) return
    setReason("수강 정원 마감 및 관리자 직권 취소")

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
    if (!reason.trim()) return
    onConfirm(reason.trim())
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] text-zinc-900 dark:text-zinc-100 p-6 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="모달 닫기"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center font-bold">
            <Ban className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              관리자 직권 주문 취소
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              주문번호: <span className="font-mono font-semibold">{orderNo}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl p-3.5 bg-zinc-50 dark:bg-[#181818] border border-zinc-100 dark:border-zinc-800/80 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-zinc-500">
              <span>취소 환불 대상 금액</span>
              <span className="font-bold text-red-600 dark:text-red-400 text-sm">
                {totalPrice.toLocaleString()}원
              </span>
            </div>
            {hasPaymentKey ? (
              <p className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-200/50 dark:border-zinc-700/50">
                • 토스페이먼츠 온라인 결제 취소 API가 즉시 호출되어 전액 환불 처리됩니다.
              </p>
            ) : (
              <p className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-200/50 dark:border-zinc-700/50">
                • 결제키가 없는 주문 건으로 DB 주문 상태가 취소로 변경됩니다.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              관리자 취소 사유 입력
            </label>
            <textarea
              rows={3}
              value={reason}
              disabled={isSubmitting}
              onChange={(e) => setReason(e.target.value)}
              placeholder="취소 사유를 구체적으로 입력하세요 (예: 폐강, 수강신청 오류, 본인 요청 등)"
              className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181818] text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all resize-none disabled:opacity-50"
            />
            <p className="text-[11px] text-zinc-400 mt-1 pl-1">
              * 사유 앞머리에 자동으로 <span className="font-bold text-red-500">[관리자]</span> 태그가 붙어 저장됩니다.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors disabled:opacity-40"
            >
              닫기
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !reason.trim()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white transition-colors shadow-sm disabled:opacity-40"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>취소 승인 중...</span>
                </>
              ) : (
                <span>관리자 취소 확정</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
