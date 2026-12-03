"use client"

import React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"
import { CourseMenu } from "@/components/CourseMenu"
import { CourseHeaderSearch, SearchFilterState } from "@/components/CourseHeaderSearch"
import { LoginModal } from "@/components/LoginModal"
import {
  AlertTriangle,
  RotateCcw,
  ShoppingCart,
  ArrowRight,
  ReceiptText,
} from "lucide-react"

export function PaymentFailClient() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const code = searchParams.get("code") || "UNKNOWN_ERROR"
  const rawMessage = searchParams.get("message") || "결제 진행 중 오류가 발생했습니다."
  const orderId = searchParams.get("orderId")

  const { cartCount, orderCompletedCount, isLoginModalOpen, openLoginModal, closeLoginModal } = useCart()

  // 사용자가 결제창을 닫거나 취소한 경우 부드럽게 메시지 표시
  const isCanceledByUser =
    code === "PAY_PROCESS_CANCELED" ||
    code === "USER_CANCEL" ||
    rawMessage.includes("취소")

  const displayMessage = isCanceledByUser
    ? "결제를 취소했습니다. 다시 결제하시거나 장바구니에서 다른 과목을 선택할 수 있습니다."
    : rawMessage

  const handleSearch = (filter: SearchFilterState) => {
    router.push("/")
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#181818] text-zinc-900 dark:text-zinc-100 font-sans">
      {/* 1. 좌측 사이드바 메뉴 */}
      <CourseMenu
        onSelect={(cat, sub) => {
          router.push("/")
        }}
      />

      {/* 2. 우측 메인 영역 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        {/* 상단 검색 헤더 */}
        <CourseHeaderSearch
          onSearch={handleSearch}
          onOpenLogin={openLoginModal}
          cartCount={cartCount}
          orderCompletedCount={orderCompletedCount}
        />

        {/* 본문 영역 */}
        <main className="flex-1 p-8 md:p-10 max-w-[1200px] w-full mx-auto pb-24 flex flex-col items-center justify-center">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-8 shadow-sm text-center animate-in zoom-in-95 duration-200 space-y-6">
            <div
              className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
                isCanceledByUser
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "bg-red-500/10 text-red-600 dark:text-red-400"
              }`}
            >
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2 border ${
                  isCanceledByUser
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/60 dark:border-amber-900/40"
                    : "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400 border-red-200/60 dark:border-red-900/40"
                }`}
              >
                {isCanceledByUser ? "결제 취소" : "결제 승인 실패"}
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                {isCanceledByUser ? "결제를 취소했습니다" : "결제 처리에 실패했습니다"}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-md mx-auto leading-relaxed">
                {displayMessage}
              </p>
            </div>

            {/* 에러 코드 및 주문번호 안내 박스 */}
            <div className="rounded-xl bg-zinc-50 dark:bg-[#1a1a1a] border border-zinc-100 dark:border-zinc-800 p-4 text-xs text-left space-y-2">
              {orderId && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">주문번호</span>
                  <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                    {orderId}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">에러 코드</span>
                <span className="font-mono text-zinc-600 dark:text-zinc-400">
                  {code}
                </span>
              </div>
            </div>

            {/* 액션 버튼 그룹 */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              {orderId ? (
                <Link
                  href={`/checkout?orderNo=${encodeURIComponent(orderId)}`}
                  className="flex-1 w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-md cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>다시 결제하기</span>
                </Link>
              ) : null}

              <Link
                href="/cart"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>장바구니로 돌아가기</span>
              </Link>
            </div>
          </div>
        </main>
      </div>

      {/* 로그인 팝업 모달 */}
      <LoginModal isOpen={isLoginModalOpen} onClose={closeLoginModal} />
    </div>
  )
}
