"use client"

import React, { useState } from "react"
import { Course } from "@/types/course"
import { CourseCard } from "./CourseCard"
import { CourseDetailModal } from "./CourseDetailModal"
import { Plus } from "lucide-react"

interface CourseSectionProps {
  title: string
  description: string
  categoryName: string
  icon: React.ReactNode
  courses: Course[]
  onOpenMore?: (category: string) => void
}

export function CourseSection({
  title,
  description,
  categoryName,
  icon,
  courses,
  onOpenMore,
}: CourseSectionProps) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)

  return (
    <section>
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                {title}
              </h2>
              {/* 이수구분 텍스트 오른쪽 '+' 기호 링크 */}
              <button
                type="button"
                onClick={() => onOpenMore?.(categoryName)}
                title={`${title} 전체 과목 보기`}
                aria-label={`${title} 전체 과목 보기`}
                className="inline-flex items-center justify-center w-6 h-6 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:border-blue-500 dark:hover:text-blue-400 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenMore?.(categoryName)}
          className="text-xs font-semibold px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition-colors"
        >
          {courses.length}개 과목 추천
        </button>
      </div>

      {courses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {courses.map((course, idx) => (
            <CourseCard
              key={`${course.학수번호 || idx}-${idx}`}
              course={course}
              onDetail={(c) => setSelectedCourse(c)}
            />
          ))}
        </div>
      ) : (
        <div className="p-8 text-center text-sm text-zinc-500 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
          등록된 교과목이 없습니다.
        </div>
      )}

      {/* 자세히 팝업 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        onClose={() => setSelectedCourse(null)}
      />
    </section>
  )
}
