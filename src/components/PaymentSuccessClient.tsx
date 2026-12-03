"use client"

import React, { useEffect, useState, useRef } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"
import { CourseMenu } from "@/components/CourseMenu"
import { CourseHeaderSearch, SearchFilterState } from "@/components/CourseHeaderSearch"
import { LoginModal } from "@/components/LoginModal"
import {
  CheckCircle2,
  XCircle,
  ReceiptText,
  ShoppingCart,
  ArrowRight,
  CreditCard,
  Calendar,
  AlertCircle,
  Loader2,
} from "lucide-react"

interface ConfirmResult {
  orderId: string
  amount: number
  method?: string
  paymentData?: any
}

export function PaymentSuccessClient() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const paymentKey = searchParams.get("paymentKey")
  const orderId = searchParams.get("orderId")
  const amountStr = searchParams.get("amount")

  const { user, isLoading: isAuthLoading } = useAuth()
  const {
    cartCount,
    orderCompletedCount,
    refreshCart,
    showToast,
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
  } = useCart()

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmResult, setConfirmResult] = useState<ConfirmResult | null>(null)

  // React StrictMode에서 중복 호출 방지용 ref
  const isConfirmRequestedRef = useRef<boolean>(false)

  useEffect(() => {
    if (isAuthLoading) return
    if (!user) {
      router.replace("/")
      return
    }

    if (!paymentKey || !orderId || !amountStr) {
      setErrorMsg("유효한 결제 승인 정보가 전달되지 않았습니다.")
      setIsLoading(false)
      return
    }

    if (isConfirmRequestedRef.current) return
    isConfirmRequestedRef.current = true

    async function confirmPayment() {
      setIsLoading(true)
      setErrorMsg(null)

      try {
        const res = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount: Number(amountStr),
          }),
        })

        const data = await res.json()

        if (!res.ok || !data.success) {
          console.error("Payment confirm failed:", data)
          setErrorMsg(data.message || "결제 승인 처리 중 오류가 발생했습니다.")
          return
        }

        // 성공 시 장바구니 Context 새로고침 (헤더 배지 동기화)
        await refreshCart()

        // 완료 토스트 알림
        showToast("결제 및 수강신청이 완료되었습니다.")

        const paymentData = data.paymentData || {}
        const method =
          paymentData.method ||
          (paymentData.easyPay ? `간편결제 (${paymentData.easyPay.provider})` : "신용카드")

        setConfirmResult({
          orderId: orderId!,
          amount: Number(amountStr),
          method,
          paymentData,
        })
      } catch (err: any) {
        console.error("Confirm fetch exception:", err)
        setErrorMsg(err.message || "서버 통신 중 오류가 발생했습니다.")
      } finally {
        setIsLoading(false)
      }
    }

    confirmPayment()
  }, [paymentKey, orderId, amountStr, user, isAuthLoading, router, refreshCart, showToast])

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
          {isLoading ? (
            /* 로딩 상태: 결제 승인 중 */
            <div className="py-20 px-8 text-center rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-md w-full">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center mb-4">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                결제를 승인하고 있습니다
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                잠시만 기다려 주세요. 결제 승인 및 수강신청을 완료하는 중입니다...
              </p>
            </div>
          ) : errorMsg ? (
            /* 실패 화면 */
            <div className="py-16 px-8 text-center rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-md w-full animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center mb-4">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                결제 승인 실패
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-6 leading-relaxed">
                {errorMsg}
              </p>
              <Link
                href="/cart"
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>장바구니로 돌아가기</span>
              </Link>
            </div>
          ) : confirmResult ? (
            /* 성공 완료 화면 */
            <div className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-8 shadow-sm text-center animate-in zoom-in-95 duration-200 space-y-6">
              <div className="w-16 h-16 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/40 mb-2">
                  결제 및 수강신청 완료
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  결제가 정상 완료되었습니다!
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  선택하신 교양 교과목 수강신청이 성공적으로 접수되었습니다.
                </p>
              </div>

              {/* 결제 정보 요약 카드 */}
              <div className="rounded-xl bg-zinc-50 dark:bg-[#1a1a1a] border border-zinc-100 dark:border-zinc-800 p-5 text-xs text-left space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-200/70 dark:border-zinc-800">
                  <span className="text-zinc-500 dark:text-zinc-400">주문번호</span>
                  <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                    {confirmResult.orderId}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">결제수단</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {confirmResult.method || "신용카드"}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                  <span className="text-zinc-700 dark:text-zinc-300 font-semibold text-sm">
                    총 결제금액
                  </span>
                  <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
                    {confirmResult.amount.toLocaleString()}원
                  </span>
                </div>
              </div>

              {/* 버튼 그룹 */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <Link
                  href="/orders"
                  className="flex-1 w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-md cursor-pointer"
                >
                  <ReceiptText className="w-4 h-4" />
                  <span>주문내역 보기</span>
                </Link>

                <Link
                  href="/"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>교과목 더 둘러보기</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* 로그인 팝업 모달 */}
      <LoginModal isOpen={isLoginModalOpen} onClose={closeLoginModal} />
    </div>
  )
}
