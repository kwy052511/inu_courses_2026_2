"use client"

import React from "react"
import { Course } from "@/types/course"
import { ShoppingCart, Check, Info, Clock, User, Award, Users, BookOpen, Coins } from "lucide-react"
import { useCart } from "@/contexts/CartContext"

interface CourseCardProps {
  course: Course
  onDetail?: (course: Course) => void
  onAddToCart?: (course: Course) => void
}

export function CourseCard({ course, onDetail, onAddToCart }: CourseCardProps) {
  const { isInCart, toggleCart } = useCart()

  // 순번 (course_id)
  const courseId = course.순번
  const inCart = isInCart(courseId)

  // 시간표 텍스트 정리 (예: [12-203:수(2)(3)(4)] -> 수(2)(3)(4) 12-203)
  const rawSchedule = course["시간표(교시)"] || course["시간표(시간)"] || "시간표 미정"
  const cleanSchedule = rawSchedule.replace(/^\[|\]$/g, "").trim()

  const formattedPrice =
    course["수강가격"] != null
      ? `${Number(course["수강가격"]).toLocaleString()}원`
      : "-"

  const handleCartClick = () => {
    if (onAddToCart) {
      onAddToCart(course)
    } else if (courseId !== undefined) {
      toggleCart(courseId, course.교과목명)
    }
  }

  return (
    <div className="group relative flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-white p-6 shadow-sm transition-colors duration-150 hover:border-blue-500 hover:ring-1 hover:ring-blue-500 dark:border-zinc-800 dark:bg-[#252525] dark:hover:border-blue-400 dark:hover:ring-blue-400">
      {/* 카드 상단: 이수영역 태그 및 '자세히' (i 아이콘) 버튼 */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-700/60">
              <BookOpen className="w-3.5 h-3.5 text-blue-500" />
              {course.이수영역 || course.이수구분}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60">
              {course.학점}학점
            </span>
          </div>

          {/* '자세히' 버튼: i 아이콘만 표시 */}
          <button
            type="button"
            onClick={() => onDetail?.(course)}
            title="자세히 보기"
            aria-label="자세히 보기"
            className="p-1.5 text-zinc-400 hover:text-blue-600 dark:text-zinc-500 dark:hover:text-blue-400 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* 교과목명 */}
        <h3 className="text-[17px] font-bold text-zinc-900 dark:text-zinc-50 tracking-tight line-clamp-1 mb-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {course.교과목명}
        </h3>

        {/* 상세 정보 리스트 (design_ref2.png 스타일의 key-value 테이블) */}
        <div className="space-y-2.5 pt-3.5 pb-1 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
          {/* 담당교수 */}
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <User className="w-3.5 h-3.5" />
              담당교수
            </span>
            <span className="font-medium text-zinc-900 dark:text-zinc-200 text-sm">
              {course.담당교수 || "미지정"}
            </span>
          </div>

          {/* 시간표 */}
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 flex-shrink-0">
              <Clock className="w-3.5 h-3.5" />
              시간표
            </span>
            <span className="font-medium text-zinc-900 dark:text-zinc-200 truncate ml-2 text-right" title={cleanSchedule}>
              {cleanSchedule}
            </span>
          </div>

          {/* 정원 */}
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <Users className="w-3.5 h-3.5" />
              수강정원
            </span>
            <span className="font-medium text-zinc-900 dark:text-zinc-200">
              {course.정원 ? `${course.정원}명` : "-"}
            </span>
          </div>

          {/* 수강가격 */}
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <Coins className="w-3.5 h-3.5" />
              수강가격
            </span>
            <span className="font-semibold text-blue-600 dark:text-blue-400 text-sm">
              {formattedPrice}
            </span>
          </div>

          {/* 성적평가 */}
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <Award className="w-3.5 h-3.5" />
              성적평가
            </span>
            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {course.성적평가 || "상대평가"}
            </span>
          </div>
        </div>
      </div>

      {/* 카드 하단 액션: '장바구니' / '담김 ✓' 버튼 */}
      <div className="pt-3">
        <button
          type="button"
          onClick={handleCartClick}
          className={`w-full flex items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-all active:scale-[0.99] shadow-sm cursor-pointer ${
            inCart
              ? "bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 border border-zinc-300/80 dark:border-zinc-700"
              : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          }`}
        >
          {inCart ? (
            <>
              <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
              <span>담김 ✓</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>장바구니</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
