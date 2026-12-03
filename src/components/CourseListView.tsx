"use client"

import React, { useState } from "react"
import { Course } from "@/types/course"
import { CourseCard } from "./CourseCard"
import { CourseDetailModal } from "./CourseDetailModal"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowLeft,
  BookOpen,
} from "lucide-react"

interface CourseListViewProps {
  title: string
  subtitle?: string
  courses: Course[]
  onBackToHome: () => void
  isLoading?: boolean
}

const ITEMS_PER_PAGE = 24 // 4개씩 6줄 = 24개

export function CourseListView({
  title,
  subtitle,
  courses,
  onBackToHome,
  isLoading = false,
}: CourseListViewProps) {
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)

  const totalPages = Math.max(1, Math.ceil(courses.length / ITEMS_PER_PAGE))

  // 페이지 범위 제한
  const validPage = Math.min(Math.max(1, currentPage), totalPages)
  const startIndex = (validPage - 1) * ITEMS_PER_PAGE
  const currentCourses = courses.slice(startIndex, startIndex + ITEMS_PER_PAGE)

  // 페이지 번호 리스트 계산 (최대 5개 노출)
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

  const handlePageChange = (p: number) => {
    setCurrentPage(p)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 상단 네비게이션 및 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBackToHome}
            className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm"
            title="메인 추천 목록으로 돌아가기"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                {title}
              </h2>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                총 {courses.length}개 과목
              </span>
            </div>
            {subtitle && (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* 현재 페이지 인디케이터 */}
        <div className="text-sm text-zinc-500 dark:text-zinc-400">
          페이지 <span className="font-semibold text-zinc-900 dark:text-zinc-100">{validPage}</span> / {totalPages}
        </div>
      </div>

      {/* 로딩 상태 */}
      {isLoading ? (
        <div className="py-24 text-center text-zinc-500">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">교과목 데이터를 불러오는 중입니다...</p>
        </div>
      ) : currentCourses.length > 0 ? (
        /* 4열 x 6행 = 24개 그리드 레이아웃 */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {currentCourses.map((course, idx) => (
            <CourseCard
              key={`${course.학수번호 || idx}-${startIndex + idx}`}
              course={course}
              onDetail={(c) => setSelectedCourse(c)}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center text-sm text-zinc-500 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
          해당 영역에 개설된 교과목이 없습니다.
        </div>
      )}

      {/* 하단 페이지네이션 컴포넌트 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-8 pb-12">
          {/* 첫 페이지로 */}
          <button
            type="button"
            onClick={() => handlePageChange(1)}
            disabled={validPage === 1}
            aria-label="첫 페이지"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* 이전 페이지 */}
          <button
            type="button"
            onClick={() => handlePageChange(validPage - 1)}
            disabled={validPage === 1}
            aria-label="이전 페이지"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* 페이지 번호 목록 */}
          <div className="flex items-center gap-1 mx-1">
            {getPageNumbers().map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handlePageChange(num)}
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
            onClick={() => handlePageChange(validPage + 1)}
            disabled={validPage === totalPages}
            aria-label="다음 페이지"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* 마지막 페이지로 */}
          <button
            type="button"
            onClick={() => handlePageChange(totalPages)}
            disabled={validPage === totalPages}
            aria-label="마지막 페이지"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 자세히 팝업 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        onClose={() => setSelectedCourse(null)}
      />
    </div>
  )
}
