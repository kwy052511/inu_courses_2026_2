"use client"

import React, { useEffect, useState, useMemo, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Course } from "@/types/course"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"
import { CourseMenu } from "@/components/CourseMenu"
import { CourseHeaderSearch, SearchFilterState } from "@/components/CourseHeaderSearch"
import { LoginModal } from "@/components/LoginModal"
import { CourseDetailModal } from "@/components/CourseDetailModal"
import { CartTimetable } from "@/components/CartTimetable"
import { OrderConfirmModal } from "@/components/OrderConfirmModal"
import { createClient } from "@/lib/supabase/client"
import {
  Trash2,
  ShoppingCart,
  ArrowRight,
  BookOpen,
  Info,
  Clock,
  User,
  Calculator,
  GraduationCap,
  CreditCard,
  CheckSquare,
  Square,
  Calendar,
  List,
} from "lucide-react"

interface CartJoinedItem {
  id: string
  user_id: string
  course_id: number
  created_at: string
  courses: Course | null
}

export function CartPageClient() {
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  const {
    cartCount,
    removeFromCart,
    removeMultipleFromCart,
    refreshCart,
    showToast,
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
  } = useCart()

  const [items, setItems] = useState<CartJoinedItem[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [modalCourse, setModalCourse] = useState<Course | null>(null)
  const [activeTab, setActiveTab] = useState<"list" | "timetable">("list")
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false)
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false)
  const [isSubmittingPayment, setIsSubmittingPayment] = useState<boolean>(false)

  // 조인 데이터 조회 함수
  const fetchCartWithCourses = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/cart")
      if (res.status === 401) {
        setItems([])
        return
      }
      const data = await res.json()
      const list: CartJoinedItem[] = data.items || []
      setItems(list)

      // 기본적으로 모든 항목 선택 상태로 초기화
      const allCourseIds = list
        .map((it) => it.course_id)
        .filter((id): id is number => typeof id === "number")
      setSelectedIds(new Set(allCourseIds))
    } catch (err) {
      console.error("Failed to load cart with courses:", err)
      setItems([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAuthLoading) return
    if (!user) {
      setIsLoading(false)
      openLoginModal()
      return
    }
    fetchCartWithCourses()
  }, [user, isAuthLoading, fetchCartWithCourses, openLoginModal])

  // 전체 선택 / 해제 토글
  const allCourseIds = useMemo(() => {
    return items.map((it) => it.course_id).filter((id): id is number => typeof id === "number")
  }, [items])

  const isAllSelected = items.length > 0 && selectedIds.size === items.length

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(allCourseIds))
    }
  }

  const handleToggleItem = (courseId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(courseId)) {
        next.delete(courseId)
      } else {
        next.add(courseId)
      }
      return next
    })
  }

  // 단일 삭제
  const handleDeleteItem = async (courseId: number, courseName?: string) => {
    const ok = await removeFromCart(courseId, courseName)
    if (ok) {
      setItems((prev) => prev.filter((it) => it.course_id !== courseId))
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(courseId)
        return next
      })
    }
  }

  // 선택 삭제
  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return
    const idsToDelete = Array.from(selectedIds)
    const ok = await removeMultipleFromCart(idsToDelete)
    if (ok) {
      setItems((prev) => {
        const remaining = prev.filter((it) => !selectedIds.has(it.course_id))
        // 남아있는 과목들을 기본적으로 전체 선택 상태로 유지
        const remainingIds = remaining
          .map((it) => it.course_id)
          .filter((id): id is number => typeof id === "number")
        setSelectedIds(new Set(remainingIds))
        return remaining
      })
    }
  }

  // 요약 통계 계산 (선택된 항목 기준)
  const summary = useMemo(() => {
    let totalCredits = 0
    let totalPrice = 0
    let count = 0

    items.forEach((it) => {
      if (selectedIds.has(it.course_id) && it.courses) {
        count += 1
        totalCredits += Number(it.courses.학점 || 0)
        totalPrice += Number(it.courses["수강가격"] || 0)
      }
    })

    return {
      selectedCount: count,
      totalCredits,
      totalPrice,
    }
  }, [items, selectedIds])

  // 선택된 교과목 목록 객체 추출
  const selectedCourses = useMemo(() => {
    return items
      .filter((it) => selectedIds.has(it.course_id) && it.courses !== null)
      .map((it) => it.courses as Course)
  }, [items, selectedIds])

  // 수강신청 주문 처리 함수
  const handleProceedOrder = async () => {
    if (isSubmittingOrder) return
    const courseIds = Array.from(selectedIds)
    if (courseIds.length === 0) return

    setIsSubmittingOrder(true)
    try {
      const supabase = createClient()
      const { data: orderId, error } = await supabase.rpc("create_order", {
        p_course_ids: courseIds,
      })

      if (error) {
        console.error("Order creation error:", error)
        showToast("수강신청 실패: " + (error.message || "오류가 발생했습니다."))
        setIsSubmittingOrder(false)
        return
      }

      // 장바구니 Context 새로고침 (헤더 배지 숫자 동기화)
      await refreshCart()

      // 모달 닫기 및 완료 토스트 출력 후 /orders 페이지로 이동
      setIsConfirmModalOpen(false)
      showToast("수강신청이 완료되었습니다.")
      router.push("/orders")
    } catch (err: any) {
      console.error("Order submit exception:", err)
      showToast("수강신청 처리 중 오류가 발생했습니다.")
    } finally {
      setIsSubmittingOrder(false)
    }
  }

  // 결제대기 주문 생성 및 결제창(/checkout) 이동 처리
  const handleProceedPayment = async () => {
    if (isSubmittingPayment) return
    const courseIds = Array.from(selectedIds)
    if (courseIds.length === 0) return

    setIsSubmittingPayment(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.rpc("create_pending_order", {
        p_course_ids: courseIds,
      })

      if (error) {
        console.error("Create pending order error:", error)
        showToast("주문 생성 실패: " + (error.message || "오류가 발생했습니다."))
        setIsSubmittingPayment(false)
        return
      }

      // data는 배열 형태로 반환: [{ order_id, order_no, order_name, total_price }]
      const pendingOrder = Array.isArray(data) ? data[0] : data
      if (!pendingOrder || !pendingOrder.order_no) {
        showToast("주문번호를 생성하지 못했습니다.")
        setIsSubmittingPayment(false)
        return
      }

      setIsPaymentModalOpen(false)
      // 생성된 order_no로 /checkout 페이지 이동
      router.push(`/checkout?orderNo=${encodeURIComponent(pendingOrder.order_no)}`)
    } catch (err: any) {
      console.error("Payment proceed exception:", err)
      showToast("결제 준비 중 오류가 발생했습니다.")
      setIsSubmittingPayment(false)
    }
  }

  // 상단 검색 실행 시 메인 페이지로 이동하여 검색 결과 표시
  const handleSearch = (filter: SearchFilterState) => {
    router.push("/")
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
        />

        {/* 본문 영역 */}
        <main className="flex-1 p-8 md:p-10 max-w-[1600px] w-full mx-auto pb-24">
          {/* 타이틀 헤더 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800 mb-8">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    수강신청 장바구니
                  </h1>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    총 {items.length}개 과목
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  관심 교과목을 담아두고 총 학점 및 수강가격을 미리 확인하세요.
                </p>
              </div>
            </div>

            {/* 메인으로 가기 */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm self-start sm:self-auto"
            >
              <span>교과목 더 둘러보기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 탭 네비게이션 ('과목 목록' vs '시간표 보기') */}
          {user && items.length > 0 && !isLoading && (
            <div className="flex items-center gap-2 mb-6 border-b border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab("list")}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
                  activeTab === "list"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <List className="w-4 h-4" />
                <span>과목 목록 ({items.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("timetable")}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
                  activeTab === "timetable"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>시간표 보기</span>
              </button>
            </div>
          )}

          {/* 로딩 상태 */}
          {isLoading ? (
            <div className="py-28 text-center text-zinc-500">
              <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm">장바구니 교과목을 불러오는 중입니다...</p>
            </div>
          ) : !user ? (
            /* 로그인 필요 안내 */
            <div className="py-24 px-6 text-center rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-lg mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center mb-4">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                로그인이 필요합니다
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-6">
                장바구니 내역을 확인하고 수강 신청을 진행하려면 로그인해 주세요.
              </p>
              <button
                type="button"
                onClick={openLoginModal}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm"
              >
                Google 계정으로 로그인하기
              </button>
            </div>
          ) : items.length === 0 ? (
            /* 장바구니가 비어 있는 경우 */
            <div className="py-24 px-6 text-center rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-lg mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 mx-auto flex items-center justify-center mb-4">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                장바구니가 비어 있습니다
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-6">
                원하는 교과목 카드의 장바구니 버튼을 눌러 관심 과목을 담아보세요.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm"
              >
                <span>교과목 둘러보기</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : activeTab === "timetable" ? (
            /* 시간표 보기 탭 */
            <CartTimetable
              courses={items.map((it) => it.courses).filter((c): c is Course => c !== null)}
              onDetail={(c) => setModalCourse(c)}
            />
          ) : (
            /* 장바구니 리스트 + 요약 박스 레이아웃 */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* 좌측/상단: 장바구니 테이블 영역 (8/12) */}
              <div className="lg:col-span-8 space-y-4">
                {/* 액션 바: 전체 선택 & 선택 삭제 */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="flex items-center gap-2 font-semibold text-zinc-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                    >
                      {isAllSelected ? (
                        <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <Square className="w-4 h-4 text-zinc-400" />
                      )}
                      <span>전체 선택 ({selectedIds.size}/{items.length})</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    disabled={selectedIds.size === 0}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>선택 삭제</span>
                  </button>
                </div>

                {/* 교과목 테이블 */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] text-zinc-500 dark:text-zinc-400 font-semibold">
                          <th className="py-3.5 pl-4 pr-2 w-10 text-center">선택</th>
                          <th className="py-3.5 px-3">이수구분</th>
                          <th className="py-3.5 px-3">이수영역</th>
                          <th className="py-3.5 px-3">교과목명</th>
                          <th className="py-3.5 px-3">담당교수</th>
                          <th className="py-3.5 px-3">시간표</th>
                          <th className="py-3.5 px-3 text-center">학점</th>
                          <th className="py-3.5 px-3 text-right">수강가격</th>
                          <th className="py-3.5 px-3 text-center w-20">관리</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {items.map((it) => {
                          const course = it.courses
                          if (!course) return null
                          const isSelected = selectedIds.has(it.course_id)
                          const rawSchedule =
                            course["시간표(교시)"] || course["시간표(시간)"] || "시간표 미정"
                          const cleanSchedule = rawSchedule.replace(/^\[|\]$/g, "").trim()

                          return (
                            <tr
                              key={it.id}
                              className={`transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${
                                isSelected ? "bg-blue-50/20 dark:bg-blue-950/10" : ""
                              }`}
                            >
                              {/* 선택 체크박스 */}
                              <td className="py-4 pl-4 pr-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleItem(it.course_id)}
                                  className="text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>

                              {/* 이수구분 */}
                              <td className="py-4 px-3 font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                                  {course.이수구분}
                                </span>
                              </td>

                              {/* 이수영역 */}
                              <td className="py-4 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                                {course.이수영역 || "-"}
                              </td>

                              {/* 교과목명 + 자세히 버튼 */}
                              <td className="py-4 px-3 font-semibold text-zinc-900 dark:text-zinc-100">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate max-w-[200px]" title={course.교과목명}>
                                    {course.교과목명}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setModalCourse(course)}
                                    title="자세히 보기"
                                    className="p-1 rounded text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>

                              {/* 담당교수 */}
                              <td className="py-4 px-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                                {course.담당교수 || "미지정"}
                              </td>

                              {/* 시간표 */}
                              <td className="py-4 px-3 text-zinc-600 dark:text-zinc-400 max-w-[180px] truncate" title={cleanSchedule}>
                                {cleanSchedule}
                              </td>

                              {/* 학점 */}
                              <td className="py-4 px-3 text-center font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                                <span className="inline-block px-1.5 py-0.5 rounded text-[11px] bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
                                  {course.학점}학점
                                </span>
                              </td>

                              {/* 수강가격 */}
                              <td className="py-4 px-3 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                {course["수강가격"] != null
                                  ? `${Number(course["수강가격"]).toLocaleString()}원`
                                  : "-"}
                              </td>

                              {/* 삭제 버튼 */}
                              <td className="py-4 px-3 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(it.course_id, course.교과목명)}
                                  className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                                  title="장바구니에서 삭제"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 우측/하단: 요약 박스 (4/12) */}
              <div className="lg:col-span-4 sticky top-28">
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-6 shadow-sm space-y-6">
                  <div className="flex items-center gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <Calculator className="w-5 h-5 text-blue-500" />
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                      수강신청 요약
                    </h3>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    {/* 선택 과목 수 */}
                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                      <span className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-zinc-400" />
                        선택 과목 수
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                        {summary.selectedCount}개{" "}
                        <span className="text-[11px] font-normal text-zinc-400">
                          (전체 {items.length}개)
                        </span>
                      </span>
                    </div>

                    {/* 총 학점 */}
                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                      <span className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-zinc-400" />
                        총 신청 학점
                      </span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                        {summary.totalCredits}학점
                      </span>
                    </div>

                    {/* 총 수강가격 */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-baseline justify-between">
                      <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-semibold text-sm">
                        <CreditCard className="w-4 h-4 text-blue-500" />
                        총 수강가격
                      </span>
                      <div className="text-right">
                        <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400">
                          {summary.totalPrice.toLocaleString()}
                        </span>
                        <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 ml-1">
                          원
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 결제/신청 버튼 */}
                  <div className="pt-2 space-y-2">
                    <button
                      type="button"
                      disabled={summary.selectedCount === 0 || isSubmittingPayment || isSubmittingOrder}
                      onClick={() => setIsPaymentModalOpen(true)}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-md cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>결제하기</span>
                    </button>

                    <button
                      type="button"
                      disabled={summary.selectedCount === 0 || isSubmittingOrder || isSubmittingPayment}
                      onClick={() => setIsConfirmModalOpen(true)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700/80 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-all cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                      <span>수강신청 진행하기</span>
                    </button>

                    <p className="text-[11px] text-center text-zinc-400 dark:text-zinc-500 pt-1">
                      선택된 교과목을 기준으로 결제 및 수강신청이 진행됩니다.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* 로그인 팝업 모달 */}
      <LoginModal isOpen={isLoginModalOpen} onClose={closeLoginModal} />

      {/* 자세히 팝업 모달 */}
      <CourseDetailModal course={modalCourse} onClose={() => setModalCourse(null)} />

      {/* 수강신청 확인 모달 */}
      <OrderConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleProceedOrder}
        courses={selectedCourses}
        totalCredits={summary.totalCredits}
        totalPrice={summary.totalPrice}
        isSubmitting={isSubmittingOrder}
      />

      {/* 결제 진행 확인 모달 */}
      <OrderConfirmModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onConfirm={handleProceedPayment}
        courses={selectedCourses}
        totalCredits={summary.totalCredits}
        totalPrice={summary.totalPrice}
        isSubmitting={isSubmittingPayment}
        title="결제 진행 확인"
        confirmButtonText="결제창으로 이동"
      />
    </div>
  )
}
