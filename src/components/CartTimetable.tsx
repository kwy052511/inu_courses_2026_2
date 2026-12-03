"use client"

import React, { useMemo } from "react"
import { Course } from "@/types/course"
import {
  DAYS_OF_WEEK,
  PERIODS,
  parseCourseSchedule,
  COURSE_COLOR_PALETTES,
} from "@/lib/timetableParser"
import { AlertTriangle, Clock, MapPin, User, Info, HelpCircle } from "lucide-react"

interface CartTimetableProps {
  courses: Course[]
  onDetail?: (course: Course) => void
}

interface CellSlotItem {
  course: Course
  color: (typeof COURSE_COLOR_PALETTES)[number]
  rawText?: string
}

export function CartTimetable({ courses, onDetail }: CartTimetableProps) {
  // 1. 각 과목에 고유 색상 매핑
  const courseColorMap = useMemo(() => {
    const map = new Map<number, (typeof COURSE_COLOR_PALETTES)[number]>()
    courses.forEach((c, idx) => {
      const color = COURSE_COLOR_PALETTES[idx % COURSE_COLOR_PALETTES.length]
      if (c.순번 !== undefined) {
        map.set(c.순번, color)
      }
    })
    return map
  }, [courses])

  // 2. 시간표 파싱 및 요일-교시 그리드 매핑, 시간표 미정 과목 분류
  const { grid, unassignedCourses, conflictsCount } = useMemo(() => {
    // grid: Map<"요일-교시", CellSlotItem[]>
    const cellMap = new Map<string, CellSlotItem[]>()
    const unassigned: Course[] = []

    courses.forEach((course) => {
      const raw = course["시간표(교시)"]
      const slots = parseCourseSchedule(raw)
      const color =
        (course.순번 !== undefined && courseColorMap.get(course.순번)) ||
        COURSE_COLOR_PALETTES[0]

      if (slots.length === 0) {
        unassigned.push(course)
      } else {
        slots.forEach((slot) => {
          const key = `${slot.day}-${slot.period}`
          const existing = cellMap.get(key) || []
          existing.push({ course, color, rawText: slot.rawText })
          cellMap.set(key, existing)
        })
      }
    })

    // 충돌(2개 이상 겹치는) 칸 수 계산
    let conflictCells = 0
    cellMap.forEach((items) => {
      if (items.length > 1) {
        conflictCells += 1
      }
    })

    return {
      grid: cellMap,
      unassignedCourses: unassigned,
      conflictsCount: conflictCells,
    }
  }, [courses, courseColorMap])

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 상단 알림 바: 시간표 충돌 여부 및 과목 범례 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-sm">
        {/* 과목 범례 칩 목록 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
            담긴 과목:
          </span>
          {courses.map((c) => {
            const color =
              (c.순번 !== undefined && courseColorMap.get(c.순번)) || COURSE_COLOR_PALETTES[0]
            return (
              <button
                key={c.학수번호 || c.순번}
                type="button"
                onClick={() => onDetail?.(c)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${color.bg} ${color.border} ${color.text} hover:opacity-80 transition-opacity cursor-pointer`}
              >
                <span className={`w-2 h-2 rounded-full ${color.dot}`} />
                <span className="truncate max-w-[140px]">{c.교과목명}</span>
              </button>
            )
          })}
        </div>

        {/* 시간표 겹침 경고 메시지 */}
        {conflictsCount > 0 ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-bold animate-pulse flex-shrink-0">
            <AlertTriangle className="w-4 h-4" />
            <span>시간표 중복 {conflictsCount}건 발생 (빨간 테두리)</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 flex-shrink-0">
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
            <span>시간표 겹침 없음</span>
          </div>
        )}
      </div>

      {/* 주간 시간표 메인 그리드 표 */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed min-w-[700px] text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] text-zinc-700 dark:text-zinc-300">
                <th className="w-24 py-3 px-2 text-center font-bold border-r border-zinc-200 dark:border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                  교시 / 시간
                </th>
                {DAYS_OF_WEEK.map((day) => (
                  <th
                    key={day}
                    className="py-3 px-2 text-center font-bold border-r last:border-r-0 border-zinc-200 dark:border-zinc-800"
                  >
                    <span className="text-sm">{day}요일</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
              {PERIODS.map((periodInfo) => {
                const isNight = periodInfo.period >= 10

                return (
                  <tr
                    key={periodInfo.period}
                    className={`transition-colors hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 ${
                      isNight ? "bg-zinc-50/30 dark:bg-[#1f1f1f]/60" : ""
                    }`}
                  >
                    {/* 교시 헤더 축 (좌측) */}
                    <td className="py-2.5 px-2 text-center border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#252525] select-none">
                      <div className="font-bold text-zinc-800 dark:text-zinc-200 text-xs">
                        {periodInfo.label}
                      </div>
                      <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                        {periodInfo.time}
                      </div>
                    </td>

                    {/* 월 ~ 토 요일별 칸 */}
                    {DAYS_OF_WEEK.map((day) => {
                      const key = `${day}-${periodInfo.period}`
                      const items = grid.get(key) || []
                      const isConflict = items.length > 1

                      return (
                        <td
                          key={key}
                          className={`p-1.5 border-r last:border-r-0 border-zinc-200 dark:border-zinc-800 align-top h-20 transition-all ${
                            isConflict
                              ? "bg-red-500/10 dark:bg-red-950/20 ring-2 ring-red-500 ring-inset rounded-sm"
                              : ""
                          }`}
                        >
                          {items.length > 0 && (
                            <div className="flex flex-col gap-1.5 h-full">
                              {items.map(({ course, color, rawText }) => (
                                <div
                                  key={`${course.순번}-${key}`}
                                  onClick={() => onDetail?.(course)}
                                  className={`group/slot relative flex-1 p-2 rounded-lg border flex flex-col justify-between transition-all cursor-pointer shadow-sm hover:shadow-md hover:scale-[1.01] ${
                                    isConflict
                                      ? "border-red-500/80 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200"
                                      : `${color.bg} ${color.border} ${color.text}`
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1">
                                      <p className="font-bold text-xs truncate leading-tight">
                                        {course.교과목명}
                                      </p>
                                      {isConflict && (
                                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 flex-shrink-0" />
                                      )}
                                    </div>

                                    {course.강의실 && (
                                      <p className="text-[10px] opacity-75 truncate mt-0.5 flex items-center gap-0.5">
                                        <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
                                        <span>
                                          {course.강의실.split("[")[1]?.replace("]", "") || course.강의실}
                                        </span>
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center justify-between text-[10px] opacity-75 pt-1 mt-1 border-t border-current/10">
                                    <span className="truncate">{course.담당교수 || "-"}</span>
                                    <span className="font-semibold">{course.학점}학점</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* '시간표 미정' 과목 별도 나열 섹션 */}
      {unassignedCourses.length > 0 && (
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#222222] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <HelpCircle className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              시간표 미정 과목 ({unassignedCourses.length}개)
            </h3>
            <span className="text-[11px] text-zinc-400">
              * 사이버강의, 온라인 비대면 강의 또는 개별 연구 과목입니다.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {unassignedCourses.map((c) => (
              <div
                key={c.학수번호 || c.순번}
                onClick={() => onDetail?.(c)}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] hover:border-blue-400 dark:hover:border-blue-500 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                      {c.이수구분}
                    </span>
                    <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                      {c.학점}학점
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                    {c.교과목명}
                  </h4>
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mt-2.5 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    {c.담당교수 || "담당교수 미정"}
                  </span>
                  <span className="text-zinc-400">온라인/자율</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
