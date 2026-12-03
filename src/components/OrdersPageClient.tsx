"use client"

import React, { useEffect, useState, useMemo, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"
import { CourseMenu } from "@/components/CourseMenu"
import { CourseHeaderSearch, SearchFilterState } from "@/components/CourseHeaderSearch"
import { LoginModal } from "@/components/LoginModal"
import { CancelOrderModal } from "@/components/CancelOrderModal"
import { createClient } from "@/lib/supabase/client"
import {
  ReceiptText,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  GraduationCap,
  CreditCard,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RotateCcw,
  Ban,
  Trash2,
  Loader2,
  Hourglass,
  ExternalLink,
} from "lucide-react"

export interface OrderItem {
  id: string
  order_id: string
  course_id: number
  course_name: string
  professor: string | null
  timetable: string | null
  category: string | null
  area: string | null
  credits: number
  price: number
  created_at: string
}

export interface Order {
  id: string
  order_no: string
  order_name: string | null
  user_id: string
  total_count: number
  total_credits: number
  total_price: number
  status: "pending" | "completed" | "cancelled" | "failed" | string
  payment_key: string | null
  payment_method: string | null
  paid_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
  order_items: OrderItem[]
}

const ITEMS_PER_PAGE = 10
const EXPIRE_MINUTES = 30 // 30분 초과 시 만료 처리

export function OrdersPageClient() {
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  const {
    cartCount,
    orderCompletedCount,
    refreshCart,
    refreshOrderCount,
    showToast,
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
  } = useCart()

  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [expandedOrderIds, setExpandedOrderIds] = useState<Set<string>>(new Set())
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null)
  const [selectedCancelOrder, setSelectedCancelOrder] = useState<Order | null>(null)
  const [isSubmittingCancel, setIsSubmittingCancel] = useState<boolean>(false)
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null)
  const [reCartingOrderId, setReCartingOrderId] = useState<string | null>(null)

  const supabase = useMemo(() => createClient(), [])

  // 주문 목록 조회
  const fetchOrders = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/orders")
      if (res.status === 401) {
        setOrders([])
        return
      }
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (err) {
      console.error("Failed to load orders:", err)
      setOrders([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAuthLoading) return
    if (!user) {
      router.replace("/")
      return
    }
    fetchOrders()
  }, [user, isAuthLoading, fetchOrders, router])

  // 카드 펼치기/접기 토글
  const toggleExpand = (orderId: string) => {
    setExpandedOrderIds((prev) => {
      const next = new Set(prev)
      if (next.has(orderId)) {
        next.delete(orderId)
      } else {
        next.add(orderId)
      }
      return next
    })
  }

  // 상단 검색 실행 시 메인 페이지로 이동
  const handleSearch = (filter: SearchFilterState) => {
    router.push("/")
  }

  // 날짜 포맷 (YYYY.MM.DD HH:mm)
  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "-"
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return dateStr
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, "0")
      const day = String(d.getDate()).padStart(2, "0")
      const hours = String(d.getHours()).padStart(2, "0")
      const minutes = String(d.getMinutes()).padStart(2, "0")
      return `${year}.${month}.${day} ${hours}:${minutes}`
    } catch {
      return dateStr
    }
  }

  // 30분 경과 여부 판단 헬퍼
  const isOrderExpired = (createdAt: string) => {
    const createdTime = new Date(createdAt).getTime()
    const now = Date.now()
    const diffMinutes = (now - createdTime) / (1000 * 60)
    return diffMinutes > EXPIRE_MINUTES
  }

  // 1. 신청 취소 버튼 클릭 시 취소 사유 모달 열기
  const handleOpenCancelModal = (order: Order) => {
    setSelectedCancelOrder(order)
  }

  // 1-1. 취소 확정 처리 (payment_key 유무에 따라 분기)
  const handleConfirmCancel = async (cancelReason: string) => {
    if (!user || !selectedCancelOrder) return
    const order = selectedCancelOrder

    setIsSubmittingCancel(true)
    setCancellingOrderId(order.id)
    try {
      if (order.payment_key) {
        // 토스페이먼츠 결제 취소 API 호출 (/api/payments/cancel)
        const res = await fetch("/api/payments/cancel", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderNo: order.order_no,
            cancelReason,
          }),
        })

        const data = await res.json()

        if (!res.ok || !data.success) {
          console.error("Payment cancel API error:", data)
          showToast("결제 취소 실패: " + (data.message || "오류가 발생했습니다."))
          return
        }

        // 로컬 상태 갱신
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: "cancelled",
                  cancelled_at: new Date().toISOString(),
                  cancel_reason: cancelReason,
                }
              : o
          )
        )
        await refreshOrderCount()
        showToast("결제가 취소되었습니다.")
        setSelectedCancelOrder(null)
      } else {
        // payment_key가 없는 기존 무료 신청 주문: cancel_user_order RPC로 상태만 변경
        const { error } = await supabase.rpc("cancel_user_order", {
          p_order_id: order.id,
        })

        if (error) {
          console.error("Cancel order error:", error)
          showToast("수강신청 취소 실패: " + error.message)
          return
        }

        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: "cancelled",
                  cancelled_at: new Date().toISOString(),
                  cancel_reason: cancelReason,
                }
              : o
          )
        )
        await refreshOrderCount()
        showToast("수강신청이 취소되었습니다.")
        setSelectedCancelOrder(null)
      }
    } catch (err: any) {
      console.error("Cancel order exception:", err)
      showToast("취소 처리 중 오류가 발생했습니다.")
    } finally {
      setIsSubmittingCancel(false)
      setCancellingOrderId(null)
    }
  }

  // 2. pending 주문 삭제 처리 (delete_pending_order RPC)
  const handleDeletePendingOrder = async (order: Order) => {
    if (!user) return
    const confirmed = window.confirm(
      `결제대기 주문 [${order.order_no}]을(를) 삭제하시겠습니까?\n삭제된 주문은 복구되지 않으며, 장바구니에서 새로 결제하실 수 있습니다.`
    )
    if (!confirmed) return

    setDeletingOrderId(order.id)
    try {
      const { data, error } = await supabase.rpc("delete_pending_order", {
        p_order_id: order.id,
      })

      if (error) {
        console.error("Delete pending order error:", error)
        showToast("주문 삭제 실패: " + error.message)
        return
      }

      setOrders((prev) => prev.filter((o) => o.id !== order.id))
      showToast(`주문번호 [${order.order_no}] 결제대기 건이 삭제되었습니다.`)
    } catch (err: any) {
      console.error("Delete order exception:", err)
      showToast("주문 삭제 처리 중 오류가 발생했습니다.")
    } finally {
      setDeletingOrderId(null)
    }
  }

  // 3. 취소/실패/만료 주문의 과목들을 cart_items에 다시 담기 (이미 담긴 과목 제외)
  const handleReAddToCart = async (order: Order) => {
    if (!user) return
    const itemsToCart = order.order_items || []
    if (itemsToCart.length === 0) {
      showToast("다시 담을 교과목 정보가 없습니다.")
      return
    }

    setReCartingOrderId(order.id)
    try {
      const { data: existingCart, error: fetchErr } = await supabase
        .from("cart_items")
        .select("course_id")
        .eq("user_id", user.id)

      if (fetchErr) {
        console.error("Fetch existing cart error:", fetchErr)
        showToast("장바구니 조회 중 오류가 발생했습니다.")
        return
      }

      const existingSet = new Set((existingCart || []).map((c) => Number(c.course_id)))
      const newItems = itemsToCart.filter((it) => !existingSet.has(Number(it.course_id)))

      if (newItems.length === 0) {
        showToast("주문 교과목이 이미 모두 장바구니에 담겨 있습니다.")
        return
      }

      const rowsToInsert = newItems.map((it) => ({
        user_id: user.id,
        course_id: it.course_id,
      }))

      const { error: insertErr } = await supabase.from("cart_items").insert(rowsToInsert)

      if (insertErr) {
        console.error("Insert into cart error:", insertErr)
        showToast("장바구니 담기 실패: " + insertErr.message)
        return
      }

      await refreshCart()

      if (newItems.length === itemsToCart.length) {
        showToast(`${newItems.length}개 과목이 장바구니에 다시 담겼습니다.`)
      } else {
        showToast(`이미 담긴 과목을 제외한 ${newItems.length}개 과목이 장바구니에 담겼습니다.`)
      }
    } catch (err: any) {
      console.error("Re-add to cart exception:", err)
      showToast("장바구니 담기 처리 중 오류가 발생했습니다.")
    } finally {
      setReCartingOrderId(null)
    }
  }

  // 페이지네이션 계산
  const totalPages = Math.max(1, Math.ceil(orders.length / ITEMS_PER_PAGE))
  const validPage = Math.min(Math.max(1, currentPage), totalPages)
  const startIndex = (validPage - 1) * ITEMS_PER_PAGE
  const currentOrders = orders.slice(startIndex, startIndex + ITEMS_PER_PAGE)

  const getPageNumbers = () => {
    const pages: number[] = []
    let start = Math.max(1, validPage - 2)
    let end = Math.min(totalPages, start + 4)
    if (end - start < 4) {
      start = Math.max(1, end - 4)
    }
    for (let i = start; i <= end; i++) {
      pages.push(i)
    }
    return pages
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#181818] text-zinc-900 dark:text-zinc-100 font-sans">
      {/* 1. 좌측 사이드바 메뉴 (기존 스타일 유지) */}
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
                <ReceiptText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    주문내역
                  </h1>
                  {!isLoading && (
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      총 {orders.length}건
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  수강신청 및 결제 완료된 주문내역을 확인할 수 있습니다.
                </p>
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm self-start sm:self-auto"
            >
              <span>교과목 더 둘러보기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 본문 콘텐츠 */}
          {isLoading ? (
            <div className="py-28 text-center text-zinc-500">
              <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm">주문내역을 불러오는 중입니다...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-24 px-6 text-center rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-lg mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 mx-auto flex items-center justify-center mb-4">
                <ReceiptText className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                주문내역이 없습니다
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-6">
                장바구니에 담긴 교과목을 확인하고 수강신청 및 결제를 진행해 보세요.
              </p>
              <Link
                href="/cart"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>장바구니로 이동</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {currentOrders.map((order) => {
                const isExpanded = expandedOrderIds.has(order.id)
                const isCompleted = order.status === "completed"
                const isPending = order.status === "pending"
                const isCancelled = order.status === "cancelled"
                const isFailed = order.status === "failed"

                // 30분 초과 만료 여부 (pending 상태일 때만)
                const isExpired = isPending && isOrderExpired(order.created_at)

                const isCancelling = cancellingOrderId === order.id
                const isDeleting = deletingOrderId === order.id
                const isReCarting = reCartingOrderId === order.id

                return (
                  <div
                    key={order.id}
                    className={`rounded-2xl border transition-all ${
                      isCompleted
                        ? "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700"
                        : isPending && !isExpired
                        ? "border-amber-200 dark:border-amber-800/60 bg-amber-50/20 dark:bg-amber-950/10 shadow-sm"
                        : "border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/70 dark:bg-[#1a1a1a]/70 opacity-75 hover:opacity-95 shadow-none"
                    } overflow-hidden`}
                  >
                    {/* 카드 헤더 및 요약 행 */}
                    <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      {/* 좌측: 주문번호, 일시, 상태 배지 */}
                      <div className="space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2.5">
                          <span
                            className={`font-mono text-xs font-bold tracking-wide ${
                              isCompleted || (isPending && !isExpired)
                                ? "text-zinc-900 dark:text-zinc-100"
                                : "text-zinc-500 dark:text-zinc-400 line-through"
                            }`}
                          >
                            {order.order_no}
                          </span>

                          {/* 상태 배지 4종: pending(노랑), completed(파랑), cancelled(회색), failed(빨강) + 만료(주황) */}
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/40">
                              <CheckCircle2 className="w-3 h-3" />
                              결제완료
                            </span>
                          ) : isPending && isExpired ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100/80 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                              <Hourglass className="w-3 h-3" />
                              결제시간 만료 (30분 초과)
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 animate-pulse">
                              <Clock className="w-3 h-3" />
                              결제대기
                            </span>
                          ) : isCancelled ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-700">
                              <XCircle className="w-3 h-3" />
                              취소됨
                            </span>
                          ) : isFailed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400 border border-red-200/60 dark:border-red-900/40">
                              <AlertCircle className="w-3 h-3" />
                              결제실패
                            </span>
                          ) : null}
                        </div>

                        {/* 주문일시 및 결제완료일시/취소일시 */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-zinc-400" />
                            주문일시: {formatDate(order.created_at)}
                          </span>

                          {/* completed 상태일 때: 결제수단 및 결제일시 표시 */}
                          {isCompleted && order.paid_at && (
                            <>
                              <span className="text-zinc-300 dark:text-zinc-700">•</span>
                              <span className="text-blue-600 dark:text-blue-400 font-medium">
                                결제일시: {formatDate(order.paid_at)}
                              </span>
                              {order.payment_method && (
                                <>
                                  <span className="text-zinc-300 dark:text-zinc-700">•</span>
                                  <span className="text-zinc-700 dark:text-zinc-300">
                                    결제수단: {order.payment_method}
                                  </span>
                                </>
                              )}
                            </>
                          )}

                          {/* 취소 사유 안내 */}
                          {isCancelled && order.cancel_reason && (
                            <>
                              <span className="text-zinc-300 dark:text-zinc-700">•</span>
                              <span className="text-zinc-400">사유: {order.cancel_reason}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* 우측: 요약 수치 & 동작 버튼들 */}
                      <div className="flex items-center justify-between md:justify-end gap-4 sm:gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800">
                        {/* 수치 요약 */}
                        <div className="flex items-center gap-4 sm:gap-6 text-xs">
                          <div>
                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 block">
                              신청과목
                            </span>
                            <span
                              className={`font-bold text-sm ${
                                isCompleted || isPending
                                  ? "text-zinc-900 dark:text-zinc-100"
                                  : "text-zinc-500 dark:text-zinc-400"
                              }`}
                            >
                              {order.total_count}개
                            </span>
                          </div>

                          <div>
                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 block">
                              총 학점
                            </span>
                            <span
                              className={`font-bold text-sm ${
                                isCompleted || isPending
                                  ? "text-zinc-900 dark:text-zinc-100"
                                  : "text-zinc-500 dark:text-zinc-400"
                              }`}
                            >
                              {order.total_credits}학점
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 block">
                              총 수강가격
                            </span>
                            <span
                              className={`font-extrabold text-base ${
                                isCompleted
                                  ? "text-blue-600 dark:text-blue-400"
                                  : isPending && !isExpired
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-zinc-500 dark:text-zinc-400 line-through"
                              }`}
                            >
                              {Number(order.total_price).toLocaleString()}
                              <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 ml-0.5 no-underline inline-block">
                                원
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* 동작 버튼 그룹 */}
                        <div className="flex items-center gap-2">
                          {/* 1. pending 상태일 때 버튼: [결제 계속하기] + [주문 삭제] */}
                          {isPending && !isExpired && (
                            <>
                              <Link
                                href={`/checkout?orderNo=${encodeURIComponent(order.order_no)}`}
                                className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-sm transition-all cursor-pointer"
                              >
                                <span>결제 계속하기</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>

                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeletePendingOrder(order)}
                                className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors disabled:opacity-40 cursor-pointer"
                                title="결제대기 주문 삭제"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>주문 삭제</span>
                              </button>
                            </>
                          )}

                          {/* 2. 만료된 pending 주문일 때: [만료건 삭제] + [장바구니에 다시 담기] */}
                          {isPending && isExpired && (
                            <>
                              <button
                                type="button"
                                disabled={isReCarting}
                                onClick={() => handleReAddToCart(order)}
                                className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/60 transition-colors disabled:opacity-40 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>다시 담기</span>
                              </button>

                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeletePendingOrder(order)}
                                className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors disabled:opacity-40 cursor-pointer"
                                title="만료된 주문 삭제"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>삭제</span>
                              </button>
                            </>
                          )}

                          {/* 3. completed 상태일 때: [신청 취소] */}
                          {isCompleted && (
                            <button
                              type="button"
                              disabled={isCancelling}
                              onClick={() => handleOpenCancelModal(order)}
                              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 border border-red-200/60 dark:border-red-900/40 transition-colors disabled:opacity-40 cursor-pointer"
                              title="수강신청 취소"
                            >
                              {isCancelling ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Ban className="w-3.5 h-3.5" />
                              )}
                              <span>신청 취소</span>
                            </button>
                          )}

                          {/* 4. cancelled 또는 failed 상태일 때: [장바구니에 다시 담기] */}
                          {(isCancelled || isFailed) && (
                            <button
                              type="button"
                              disabled={isReCarting}
                              onClick={() => handleReAddToCart(order)}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-900/40 transition-colors disabled:opacity-40 cursor-pointer shadow-sm"
                              title="해당 과목들을 장바구니에 다시 담기"
                            >
                              {isReCarting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="w-3.5 h-3.5" />
                              )}
                              <span>장바구니에 다시 담기</span>
                            </button>
                          )}

                          {/* 5. 상세보기 토글 버튼 */}
                          <button
                            type="button"
                            onClick={() => toggleExpand(order.id)}
                            className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer shrink-0"
                          >
                            <span>{isExpanded ? "접기" : "상세보기"}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 펼쳐졌을 때의 order_items 테이블 */}
                    {isExpanded && (
                      <div className="border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#1f1f1f]/60 p-5 sm:p-6 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                            <BookOpen className="w-4 h-4 text-blue-500" />
                            <span>
                              주문 교과목 상세 목록 ({order.order_items?.length || 0}개)
                            </span>
                          </div>

                          {(isCancelled || isFailed || isExpired) && (
                            <button
                              type="button"
                              disabled={isReCarting}
                              onClick={() => handleReAddToCart(order)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>전체 과목 장바구니에 다시 담기</span>
                            </button>
                          )}
                        </div>

                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] shadow-sm overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] text-zinc-500 dark:text-zinc-400 font-semibold">
                                  <th className="py-3 px-3.5">이수구분</th>
                                  <th className="py-3 px-3">이수영역</th>
                                  <th className="py-3 px-3">교과목명</th>
                                  <th className="py-3 px-3">담당교수</th>
                                  <th className="py-3 px-3">시간표</th>
                                  <th className="py-3 px-3 text-center">학점</th>
                                  <th className="py-3 px-3.5 text-right">수강가격</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                                {order.order_items && order.order_items.length > 0 ? (
                                  order.order_items.map((item) => {
                                    const cleanSchedule = (item.timetable || "시간표 미정")
                                      .replace(/^\[|\]$/g, "")
                                      .trim()

                                    return (
                                      <tr
                                        key={item.id}
                                        className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                                      >
                                        {/* 이수구분 */}
                                        <td className="py-3.5 px-3.5 font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                                          <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                                            {item.category || "-"}
                                          </span>
                                        </td>

                                        {/* 이수영역 */}
                                        <td className="py-3.5 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                                          {item.area || "-"}
                                        </td>

                                        {/* 교과목명 */}
                                        <td className="py-3.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100">
                                          <span
                                            className="truncate max-w-[220px] block"
                                            title={item.course_name}
                                          >
                                            {item.course_name}
                                          </span>
                                        </td>

                                        {/* 담당교수 */}
                                        <td className="py-3.5 px-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                                          {item.professor || "미지정"}
                                        </td>

                                        {/* 시간표 */}
                                        <td
                                          className="py-3.5 px-3 text-zinc-600 dark:text-zinc-400 max-w-[200px] truncate"
                                          title={cleanSchedule}
                                        >
                                          {cleanSchedule}
                                        </td>

                                        {/* 학점 */}
                                        <td className="py-3.5 px-3 text-center font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                                          <span className="inline-block px-1.5 py-0.5 rounded text-[11px] bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
                                            {item.credits}학점
                                          </span>
                                        </td>

                                        {/* 수강가격 */}
                                        <td className="py-3.5 px-3.5 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                          {Number(item.price).toLocaleString()}원
                                        </td>
                                      </tr>
                                    )
                                  })
                                ) : (
                                  <tr>
                                    <td colSpan={7} className="py-6 text-center text-zinc-400">
                                      상세 교과목 정보가 없습니다.
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}

              {/* 페이지네이션 (10건 초과 시) */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-8">
                  {/* 처음으로 */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    disabled={validPage === 1}
                    aria-label="첫 페이지"
                    className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>

                  {/* 이전 페이지 */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={validPage === 1}
                    aria-label="이전 페이지"
                    className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* 페이지 번호 목록 */}
                  <div className="flex items-center gap-1">
                    {getPageNumbers().map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setCurrentPage(num)}
                        className={`min-w-9 h-9 px-3 rounded-lg text-xs font-semibold transition-all ${
                          validPage === num
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm"
                            : "bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  {/* 다음 페이지 */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={validPage === totalPages}
                    aria-label="다음 페이지"
                    className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* 마지막으로 */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={validPage === totalPages}
                    aria-label="마지막 페이지"
                    className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* 로그인 팝업 모달 */}
      <LoginModal isOpen={isLoginModalOpen} onClose={closeLoginModal} />

      {/* 수강신청 / 결제 취소 확인 모달 */}
      <CancelOrderModal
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
