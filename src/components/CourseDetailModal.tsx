"use client"

import React, { useEffect } from "react"
import { Course } from "@/types/course"
import {
  X,
  BookOpen,
  User,
  MapPin,
  Clock,
  Coins,
  GraduationCap,
  Users,
  Award,
  Globe,
  FileText,
  Calendar,
  ShoppingCart,
  Check,
} from "lucide-react"
import { useCart } from "@/contexts/CartContext"

interface CourseDetailModalProps {
  course: Course | null
  onClose: () => void
}

export function CourseDetailModal({ course, onClose }: CourseDetailModalProps) {
  const { isInCart, toggleCart } = useCart()

  // ESC 키로 모달 닫기 및 스크롤 방지
  useEffect(() => {
    if (!course) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [course, onClose])

  if (!course) return null

  // '이수구분'부터 '원어강의'까지의 필드 리스트 정의
  const fields = [
    { label: "이수구분", value: course["이수구분"], icon: BookOpen },
    { label: "이수영역", value: course["이수영역"], icon: BookOpen },
    { label: "학수번호", value: course["학수번호"], icon: FileText },
    { label: "교과목명", value: course["교과목명"], icon: BookOpen, bold: true },
    { label: "교과목명(영문)", value: course["교과목명(영문)"], icon: Globe },
    { label: "담당교수", value: course["담당교수"], icon: User },
    { label: "강의실", value: course["강의실"], icon: MapPin },
    { label: "시간표(교시)", value: course["시간표(교시)"], icon: Clock },
    { label: "시간표(시간)", value: course["시간표(시간)"], icon: Calendar },
    { label: "교시유형", value: course["교시유형"], icon: Clock },
    {
      label: "수강가격",
      value: course["수강가격"] != null ? `${Number(course["수강가격"]).toLocaleString()}원` : "-",
      icon: Coins,
      highlight: true,
    },
    {
      label: "단가",
      value: course["단가"] != null ? `${Number(course["단가"]).toLocaleString()}원` : "-",
      icon: Coins,
    },
    { label: "학점", value: course["학점"] != null ? `${course["학점"]}학점` : "-", icon: GraduationCap },
    { label: "시수", value: course["시수"] != null ? `${course["시수"]}시간` : "-", icon: Clock },
    { label: "이론", value: course["이론"] != null ? `${course["이론"]}시간` : "-", icon: BookOpen },
    { label: "실습", value: course["실습"] != null ? `${course["실습"]}시간` : "-", icon: BookOpen },
    { label: "정원", value: course["정원"] != null ? `${course["정원"]}명` : "-", icon: Users },
    { label: "수업구분", value: course["수업구분"], icon: FileText },
    { label: "수업유형", value: course["수업유형"], icon: FileText },
    { label: "성적평가", value: course["성적평가"], icon: Award },
    { label: "원어강의", value: course["원어강의"], icon: Globe },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* 배경 오버레이 */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* 모달 컨테이너 */}
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* 모달 헤더 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828]">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {course.이수구분}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {course.학수번호 ? `[${course.학수번호}]` : ""}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 교과목 타이틀 영역 */}
        <div className="px-6 pt-5 pb-4 bg-white dark:bg-[#222222]">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            {course.교과목명}
          </h2>
          {course["교과목명(영문)"] && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-mono">
              {course["교과목명(영문)"]}
            </p>
          )}
        </div>

        {/* 필드 테이블 리스트 (이수구분 ~ 원어강의) */}
        <div className="flex-1 overflow-y-auto px-6 py-2 divide-y divide-zinc-100 dark:divide-zinc-800/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 py-3">
            {fields.map((field) => {
              const Icon = field.icon
              return (
                <div
                  key={field.label}
                  className="flex items-start justify-between py-1 text-xs"
                >
                  <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 flex-shrink-0">
                    <Icon className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
                    {field.label}
                  </span>
                  <span
                    className={`text-right font-medium ml-2 ${
                      field.highlight
                        ? "text-blue-600 dark:text-blue-400 font-bold"
                        : field.bold
                        ? "text-zinc-900 dark:text-zinc-100 font-semibold"
                        : "text-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    {field.value || "-"}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* 모달 푸터 */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] flex items-center justify-between gap-3">
          {/* 장바구니 담기 / 담김 토글 버튼 */}
          <button
            type="button"
            onClick={() => {
              if (course.순번 !== undefined) {
                toggleCart(course.순번, course.교과목명)
              }
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shadow-sm cursor-pointer ${
              course.순번 !== undefined && isInCart(course.순번)
                ? "bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 border border-zinc-300/80 dark:border-zinc-700"
                : "bg-blue-600 hover:bg-blue-500 text-white"
            }`}
          >
            {course.순번 !== undefined && isInCart(course.순번) ? (
              <>
                <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
                <span>담김 ✓</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>장바구니 담기</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
