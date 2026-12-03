"use client"

import React, { useEffect, useMemo } from "react"
import { Course } from "@/types/course"
import { parseCourseSchedule } from "@/lib/timetableParser"
import {
  X,
  AlertTriangle,
  GraduationCap,
  CreditCard,
  BookOpen,
  Calendar,
  Loader2,
  CheckCircle2,
} from "lucide-react"

interface OrderConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  courses: Course[]
  totalCredits: number
  totalPrice: number
  isSubmitting: boolean
  title?: string
  confirmButtonText?: string
}

export function OrderConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  courses,
  totalCredits,
  totalPrice,
  isSubmitting,
  title = "수강신청 확인",
  confirmButtonText = "신청하기",
}: OrderConfirmModalProps) {
  // ESC 키 닫기
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [isOpen, onClose, isSubmitting])

  // 시간표 중복 계산
  const timeConflicts = useMemo(() => {
    const slotMap = new Map<string, string[]>() // "요일-교시" -> [과목명, ...]

    courses.forEach((course) => {
      const raw = course["시간표(교시)"]
      const slots = parseCourseSchedule(raw)
      slots.forEach((slot) => {
        const key = `${slot.day}요일 ${slot.period}교시`
        const list = slotMap.get(key) || []
        list.push(course.교과목명)
        slotMap.set(key, list)
      })
    })

    const conflicts: { time: string; courseNames: string[] }[] = []
    slotMap.forEach((names, time) => {
      if (names.length > 1) {
        conflicts.push({ time, courseNames: names })
      }
    })

    return conflicts
  }, [courses])

  // 학점 초과 기준 (18학점 초과 시 경고)
  const isCreditOver = totalCredits > 18

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      {/* 배경 오버레이 */}
      <div
        onClick={() => {
          if (!isSubmitting) onClose()
        }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* 모달 본문 */}
      <div className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* 모달 상단 헤더 */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#282828]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CheckCircle2 className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                {title}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                선택한 과목 목록과 신청 내역을 확인해 주세요.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-30 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 바디: 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
          {/* 1. 경고 안내 (시간표 중복 또는 학점 초과) */}
          {(timeConflicts.length > 0 || isCreditOver) && (
            <div className="space-y-2">
              {timeConflicts.length > 0 && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-xs text-amber-800 dark:text-amber-300">
                      시간표 중복 주의 ({timeConflicts.length}건)
                    </p>
                    <p className="text-[11px] text-amber-700/90 dark:text-amber-300/80 leading-relaxed">
                      선택하신 교과목 중 동일한 요일/교시에 진행되는 강좌가 있습니다.
                    </p>
                    <ul className="text-[11px] text-amber-700/90 dark:text-amber-300/80 list-disc list-inside space-y-0.5 pt-1">
                      {timeConflicts.slice(0, 3).map((c, idx) => (
                        <li key={idx}>
                          <span className="font-medium">{c.time}</span> : {c.courseNames.join(", ")}
                        </li>
                      ))}
                      {timeConflicts.length > 3 && (
                        <li>외 {timeConflicts.length - 3}건 추가 중복</li>
                      )}
                    </ul>
                  </div>
                </div>
              )}

              {isCreditOver && (
                <div className="flex items-start gap-3 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-blue-900 dark:text-blue-200">
                  <AlertTriangle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] text-blue-800 dark:text-blue-300">
                    <span className="font-semibold">학점 기준 알림:</span> 총 {totalCredits}학점으로 통상 학기 권장 기준(18학점)을 초과하였습니다. 본인의 수강 가능 학점을 확인하세요.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. 선택 교과목 리스트 */}
          <div>
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-100 dark:border-zinc-800 text-zinc-500 font-semibold">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                선택 과목 ({courses.length}개)
              </span>
              <span>학점 / 수강가격</span>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {courses.map((course) => {
                const schedule = (
                  course["시간표(교시)"] || course["시간표(시간)"] || "시간표 미정"
                ).replace(/^\[|\]$/g, "").trim()

                return (
                  <div
                    key={course.순번}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {course.교과목명}
                        </span>
                        <span className="shrink-0 px-1.5 py-0.2 rounded text-[10px] bg-zinc-200/80 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
                          {course.이수구분}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                        {course.담당교수 || "교수 미지정"} · {schedule}
                      </div>
                    </div>

                    <div className="text-right shrink-0 whitespace-nowrap">
                      <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {course.학점}학점
                      </div>
                      <div className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        {Number(course["수강가격"] || 0).toLocaleString()}원
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 3. 합계 요약 카드 */}
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#1f1f1f] border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-zinc-400" />
                총 신청 학점
              </span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                {totalCredits}학점
              </span>
            </div>

            <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 pt-2 border-t border-zinc-200/60 dark:border-zinc-800">
              <span className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                <CreditCard className="w-4 h-4 text-blue-500" />
                총 결제/수강가격
              </span>
              <div className="text-right">
                <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
                  {totalPrice.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 ml-1">
                  원
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 모달 하단 버튼 */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#282828]/50">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-xs font-semibold shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>처리 중...</span>
              </>
            ) : (
              <span>{confirmButtonText}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
