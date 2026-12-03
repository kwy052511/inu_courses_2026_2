"use client"

import React, { useEffect, useState, useMemo, useRef } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"
import { CourseMenu } from "@/components/CourseMenu"
import { CourseHeaderSearch, SearchFilterState } from "@/components/CourseHeaderSearch"
import { LoginModal } from "@/components/LoginModal"
import { createClient } from "@/lib/supabase/client"
import { loadTossPayments, TossPaymentsWidgets } from "@tosspayments/tosspayments-sdk"
import {
  CreditCard,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Calculator,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react"

interface OrderItemSnapshot {
  id: string
  course_id: number
  course_name: string
  professor: string | null
  timetable: string | null
  category: string | null
  area: string | null
  credits: number
  price: number
}

interface PendingOrderData {
  id: string
  order_no: string
  order_name: string | null
  user_id: string
  total_count: number
  total_credits: number
  total_price: number
  status: string
  created_at: string
  order_items: OrderItemSnapshot[]
}

export function CheckoutPageClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const orderNo = searchParams.get("orderNo")

  const { user, profile, isLoading: isAuthLoading } = useAuth()
  const { cartCount, orderCompletedCount, isLoginModalOpen, openLoginModal, closeLoginModal, showToast } = useCart()

  const [order, setOrder] = useState<PendingOrderData | null>(null)
  const [isLoadingOrder, setIsLoadingOrder] = useState<boolean>(true)
  const [orderError, setOrderError] = useState<string | null>(null)

  // 토스페이먼츠 위젯 상태
  const [widgets, setWidgets] = useState<TossPaymentsWidgets | null>(null)
  const [isWidgetReady, setIsWidgetReady] = useState<boolean>(false)
  const [isRequestingPayment, setIsRequestingPayment] = useState<boolean>(false)
  const widgetRenderedRef = useRef<boolean>(false)

  const supabase = useMemo(() => createClient(), [])

  // 1. 로그인 인증 확인 및 미로그인 시 메인으로 리다이렉트
  useEffect(() => {
    if (isAuthLoading) return
    if (!user) {
      router.replace("/")
    }
  }, [user, isAuthLoading, router])

  // 2. orders 테이블에서 주문 데이터 조회 (URL 금액 대신 DB의 orders.total_price 사용)
  useEffect(() => {
    if (isAuthLoading || !user) return

    if (!orderNo) {
      setOrderError("유효하지 않은 주문 접근입니다.")
      setIsLoadingOrder(false)
      return
    }

    async function loadOrder() {
      setIsLoadingOrder(true)
      setOrderError(null)
      try {
        const { data, error } = await supabase
          .from("orders")
          .select(`
            id,
            order_no,
            order_name,
            user_id,
            total_count,
            total_credits,
            total_price,
            status,
            created_at,
            order_items (
              id,
              course_id,
              course_name,
              professor,
              timetable,
              category,
              area,
              credits,
              price
            )
          `)
          .eq("order_no", orderNo)
          .single()

        if (error || !data) {
          console.error("Fetch pending order error:", error)
          setOrderError("주문 정보를 찾을 수 없습니다.")
          return
        }

        // 본인 주문 검증
        if (!user || data.user_id !== user.id) {
          setOrderError("본인의 주문만 조회할 수 있습니다.")
          return
        }

        // pending이 아닌 주문이면 /orders로 이동
        if (data.status !== "pending") {
          showToast(`이미 처리된 주문입니다. (상태: ${data.status})`)
          router.replace("/orders")
          return
        }

        setOrder(data as PendingOrderData)
      } catch (err: any) {
        console.error("Order load exception:", err)
        setOrderError(err.message || "주문 정보를 불러오는 중 오류가 발생했습니다.")
      } finally {
        setIsLoadingOrder(false)
      }
    }

    loadOrder()
  }, [orderNo, user, isAuthLoading, supabase, router, showToast])

  // 3. 토스페이먼츠 위젯(v2) 로드 및 렌더링
  useEffect(() => {
    if (!order || order.status !== "pending" || !user) return
    if (widgetRenderedRef.current) return

    const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY
    if (!clientKey) {
      console.error("NEXT_PUBLIC_TOSS_CLIENT_KEY가 설정되지 않았습니다.")
      return
    }

    let isMounted = true

    async function initWidgets() {
      try {
        const tossPayments = await loadTossPayments(clientKey!)

        // widgets 인스턴스 생성 (customerKey는 로그인 사용자 ID)
        const widgetInstance = tossPayments.widgets({
          customerKey: user!.id,
        })

        // 결제 금액 설정 (DB의 total_price 사용)
        await widgetInstance.setAmount({
          currency: "KRW",
          value: Number(order!.total_price),
        })

        if (!isMounted) return

        // 결제 UI 렌더링 (#payment-method)
        await widgetInstance.renderPaymentMethods({
          selector: "#payment-method",
          variantKey: "DEFAULT",
        })

        if (!isMounted) return

        // 이용약관 UI 렌더링 (#agreement)
        await widgetInstance.renderAgreement({
          selector: "#agreement",
          variantKey: "AGREEMENT",
        })

        if (!isMounted) return

        widgetRenderedRef.current = true
        setWidgets(widgetInstance)
        setIsWidgetReady(true)
      } catch (err: any) {
        console.error("TossPayments widget init error:", err)
      }
    }

    initWidgets()

    return () => {
      isMounted = false
    }
  }, [order, user])

  // 4. 결제 요청 (widgets.requestPayment)
  const handleRequestPayment = async () => {
    if (!widgets || !isWidgetReady || isRequestingPayment || !order || !user) return

    setIsRequestingPayment(true)
    try {
      const origin = window.location.origin
      const customerEmail = profile?.email || user.email || ""
      const customerName = profile?.full_name || (user.user_metadata?.full_name as string) || "인천대학생"

      await widgets.requestPayment({
        orderId: order.order_no,
        orderName: order.order_name || `${order.order_items[0]?.course_name || "수강 과목"} 결제`,
        customerEmail,
        customerName,
        successUrl: `${origin}/payments/success`,
        failUrl: `${origin}/payments/fail`,
      })
      // 리다이렉트 방식이므로 정상 진행 시 토스 결제창으로 이동
    } catch (err: any) {
      console.error("requestPayment failed or cancelled:", err)
      setIsRequestingPayment(false)
      // 사용자 취소 시 에러 코드 USER_CANCEL
      if (err.code !== "USER_CANCEL") {
        showToast(err.message || "결제 요청 중 오류가 발생했습니다.")
      }
    }
  }

  const handleSearch = (filter: SearchFilterState) => {
    router.push("/")
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#181818] text-zinc-900 dark:text-zinc-100 font-sans">
      {/* 1. 좌측 사이드바 메뉴 (/cart와 동일한 구조) */}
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
        <main className="flex-1 p-8 md:p-10 max-w-[1600px] w-full mx-auto pb-24">
          {/* 타이틀 헤더 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800 mb-8">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    주문 결제
                  </h1>
                  {order && (
                    <span className="font-mono text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      {order.order_no}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  선택하신 교과목의 결제 수단을 선택하고 안전하게 결제를 완료하세요.
                </p>
              </div>
            </div>

            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm self-start sm:self-auto"
            >
              <span>장바구니로 돌아가기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 로딩 상태 */}
          {isLoadingOrder ? (
            <div className="py-28 text-center text-zinc-500">
              <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm">주문 정보를 불러오고 있습니다...</p>
            </div>
          ) : orderError ? (
            /* 주문 에러 화면 */
            <div className="py-20 px-6 text-center rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-lg mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center mb-4">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                주문 오류
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-6">
                {orderError}
              </p>
              <Link
                href="/cart"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm"
              >
                <span>장바구니로 이동</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : order ? (
            /* 2열 결제 레이아웃 */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* 좌측 영역 (7/12): 주문 과목 목록 및 토스 결제위젯 */}
              <div className="lg:col-span-7 space-y-6">
                {/* 1. 주문 과목 목록 (스냅샷) */}
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-500" />
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        주문 교과목 ({order.order_items.length}개)
                      </h3>
                    </div>
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                      총 {order.total_credits}학점
                    </span>
                  </div>

                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-72 overflow-y-auto pr-1">
                    {order.order_items.map((item) => {
                      const cleanSchedule = (item.timetable || "시간표 미정")
                        .replace(/^\[|\]$/g, "")
                        .trim()

                      return (
                        <div
                          key={item.id}
                          className="py-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {item.course_name}
                              </span>
                              <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                                {item.category || "교양"}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                              {item.professor || "담당교수 미정"} · {cleanSchedule}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-semibold text-zinc-700 dark:text-zinc-300 block">
                              {item.credits}학점
                            </span>
                            <span className="font-bold text-blue-600 dark:text-blue-400 text-[11px]">
                              {Number(item.price).toLocaleString()}원
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* 2. 토스페이먼츠 결제 UI 위젯 컨테이너 */}
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-4 sm:p-6 shadow-sm overflow-hidden space-y-2">
                  <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                    <ShieldCheck className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      결제 수단 선택 (토스페이먼츠)
                    </h3>
                  </div>

                  {/* 결제수단 위젯 렌더링 영역 */}
                  <div id="payment-method" className="w-full min-h-[300px]" />

                  {/* 이용약관 위젯 렌더링 영역 */}
                  <div id="agreement" className="w-full" />
                </div>
              </div>

              {/* 우측 영역 (5/12): 결제 요약 박스 & 최종 결제 버튼 */}
              <div className="lg:col-span-5 sticky top-28">
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-6 shadow-sm space-y-6">
                  <div className="flex items-center gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <Calculator className="w-5 h-5 text-blue-500" />
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                      결제 금액 요약
                    </h3>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    {/* 주문 과목 수 */}
                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                      <span className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-zinc-400" />
                        주문 과목 수
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                        {order.total_count}개
                      </span>
                    </div>

                    {/* 총 신청 학점 */}
                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                      <span className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-zinc-400" />
                        총 신청 학점
                      </span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                        {order.total_credits}학점
                      </span>
                    </div>

                    {/* 최종 결제 금액 */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-baseline justify-between">
                      <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-semibold text-sm">
                        <CreditCard className="w-4 h-4 text-blue-500" />
                        총 결제 금액
                      </span>
                      <div className="text-right">
                        <span className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                          {Number(order.total_price).toLocaleString()}
                        </span>
                        <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 ml-1">
                          원
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 결제하기 버튼 (위젯 준비 전 비활성화) */}
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={!isWidgetReady || isRequestingPayment}
                      onClick={handleRequestPayment}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-md cursor-pointer"
                    >
                      {isRequestingPayment ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>결제창 여는 중...</span>
                        </>
                      ) : !isWidgetReady ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>결제 수단 불러오는 중...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          <span>{Number(order.total_price).toLocaleString()}원 결제하기</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-zinc-400 dark:text-zinc-500 mt-2.5">
                      토스페이먼츠의 안전한 결제 시스템으로 보호됩니다.
                    </p>
                  </div>
                </div>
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
