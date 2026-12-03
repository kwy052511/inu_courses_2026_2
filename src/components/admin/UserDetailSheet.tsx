"use client"

import React, { useEffect } from "react"
import Image from "next/image"
import {
  X,
  User,
  Mail,
  Calendar,
  Clock,
  ShoppingCart,
  CreditCard,
  BookOpen,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Ban,
} from "lucide-react"
import { AdminUserRow } from "@/lib/admin/users"

interface UserDetailSheetProps {
  user: AdminUserRow | null
  isOpen: boolean
  onClose: () => void
}

export function UserDetailSheet({ user, isOpen, onClose }: UserDetailSheetProps) {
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

  if (!isOpen || !user) return null

  // 날짜 포맷팅
  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return "기록 없음"
    const d = new Date(dateStr)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  // 상태 배지
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            결제완료
          </span>
        )
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            결제대기
          </span>
        )
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
            취소됨
          </span>
        )
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200/60 dark:border-red-900/40">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            결제실패
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 text-zinc-600">
            {status}
          </span>
        )
    }
  }

  // 완료된 주문의 과목 목록 추출 (시간표 미리보기용)
  const completedTimetableItems: { courseName: string; timetable: string; professor: string }[] = []
  user.orders
    .filter((o) => o.status === "completed")
    .forEach((o) => {
      o.order_items.forEach((item) => {
        if (item.timetable) {
          completedTimetableItems.push({
            courseName: item.course_name,
            timetable: item.timetable.replace(/^\[|\]$/g, "").trim(),
            professor: "",
          })
        }
      })
    })

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* 배경 오버레이 */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* 우측 슬라이드 패널 (Sheet) */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside
          role="dialog"
          aria-modal="true"
          className="w-screen max-w-lg bg-white dark:bg-[#202020] text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col h-full border-l border-zinc-200 dark:border-zinc-800 animate-in slide-in-from-right duration-300"
        >
          {/* 1. 상단 패널 헤더 */}
          <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-[#1c1c1c]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  회원 상세 정보
                </h3>
                <p className="text-[11px] text-zinc-400">
                  ID: <span className="font-mono">{user.id.slice(0, 8)}...</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="패널 닫기"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 2. 패널 본문 (스크롤) */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* 기본 회원 프로필 박스 */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#242424] p-5">
              <div className="flex items-center gap-4">
                {user.avatar_url ? (
                  <Image
                    src={user.avatar_url}
                    alt={user.full_name}
                    width={56}
                    height={56}
                    className="w-14 h-14 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shadow-sm"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-lg border border-blue-500/30">
                    {user.full_name.slice(0, 1) || "U"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="text-base font-bold text-zinc-900 dark:text-zinc-50 truncate">
                    {user.full_name}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900/40">
                      인천대 학생
                    </span>
                  </div>
                </div>
              </div>

              {/* 가입일 / 마지막 로그인 / 결제 요약 */}
              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-700/60 text-xs">
                <div>
                  <span className="text-zinc-400 flex items-center gap-1 mb-0.5">
                    <Calendar className="w-3.5 h-3.5" />
                    가입일
                  </span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 font-mono text-[11px]">
                    {formatDateTime(user.created_at)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 flex items-center gap-1 mb-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    마지막 로그인
                  </span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 font-mono text-[11px]">
                    {formatDateTime(user.last_sign_in_at)}
                  </span>
                </div>
                <div className="col-span-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/40 flex items-center justify-between">
                  <span className="text-zinc-500 font-medium">누적 결제금액</span>
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                    {user.total_spent.toLocaleString()}원 ({user.completed_orders_count}건)
                  </span>
                </div>
              </div>
            </div>

            {/* 수강 시간표 미리보기 (결제 완료 과목 기준) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  <CalendarDays className="w-4 h-4 text-blue-500" />
                  <span>수강 시간표 미리보기 ({completedTimetableItems.length}과목)</span>
                </div>
              </div>

              {completedTimetableItems.length > 0 ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-3 shadow-sm space-y-2">
                  {completedTimetableItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-zinc-50 dark:bg-[#1a1a1a] border border-zinc-100 dark:border-zinc-800/80 text-xs flex items-center justify-between"
                    >
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-[200px]">
                        {item.courseName}
                      </span>
                      <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                        {item.timetable}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 text-center text-xs text-zinc-400">
                  결제 완료된 교과목 시간표가 없습니다.
                </div>
              )}
            </div>

            {/* 현재 장바구니 목록 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  <ShoppingCart className="w-4 h-4 text-amber-500" />
                  <span>현재 장바구니 목록 ({user.cart_items.length}개)</span>
                </div>
              </div>

              {user.cart_items.length > 0 ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] shadow-sm divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
                  {user.cart_items.map((item) => (
                    <div key={item.id} className="p-3 text-xs flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {item.course_name}
                          </span>
                          {item.category && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                              {item.category}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {item.professor || "담당교수 미정"} · {item.timetable || "시간표 미정"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] text-zinc-500 block">{item.credits}학점</span>
                        <span className="font-bold text-blue-600 dark:text-blue-400 text-xs">
                          {item.price.toLocaleString()}원
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 text-center text-xs text-zinc-400">
                  장바구니에 담긴 교과목이 없습니다.
                </div>
              )}
            </div>

            {/* 전체 주문내역 */}
            <div className="space-y-3 pb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  <CreditCard className="w-4 h-4 text-blue-500" />
                  <span>주문 내역 ({user.orders.length}건)</span>
                </div>
              </div>

              {user.orders.length > 0 ? (
                <div className="space-y-2.5">
                  {user.orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] p-3.5 shadow-sm space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {order.order_no}
                        </span>
                        {renderStatusBadge(order.status)}
                      </div>
                      <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-[11px]">
                        <span>
                          {order.total_count}개 과목 ({order.total_credits}학점)
                        </span>
                        <span className="font-bold text-blue-600 dark:text-blue-400 text-xs">
                          {order.total_price.toLocaleString()}원
                        </span>
                      </div>
                      <div className="pt-1 text-[10px] text-zinc-400 font-mono text-right">
                        {formatDateTime(order.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 text-center text-xs text-zinc-400">
                  주문 내역이 없습니다.
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
