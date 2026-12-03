"use client"

import React, { useState } from "react"
import Link from "next/link"
import { COURSE_CATEGORIES, CategoryMenuItem } from "@/constants/categories"
import { AdminPasswordModal } from "@/components/AdminPasswordModal"
import {
  ChevronRight,
  BookOpen,
  Layers,
  GraduationCap,
  Sparkles,
  Search,
  Shield,
} from "lucide-react"

interface CourseMenuProps {
  selectedCategory?: string
  selectedSubcategory?: string
  onSelect?: (category: string, subcategory?: string) => void
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  핵심교양: Sparkles,
  심화교양: Layers,
  기초교양: GraduationCap,
}

export function CourseMenu({
  selectedCategory,
  selectedSubcategory,
  onSelect,
}: CourseMenuProps) {
  // 기본적으로 상위메뉴 아코디언 열림
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    핵심교양: true,
    심화교양: true,
    기초교양: true,
  })

  // 관리자 비밀번호 모달 상태
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false)

  const toggleCategory = (categoryName: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }))
  }

  const handleSelect = (category: string, subcategory?: string) => {
    if (onSelect) {
      onSelect(category, subcategory)
    }
  }

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full min-h-screen bg-[#242424] text-zinc-200 border-r border-[#333333] select-none font-sans">
      {/* Header / Brand (메인 시작 페이지로 새로고침 이동) */}
      <div className="p-4 border-b border-[#333333]">
        <a
          href="/"
          className="flex items-center gap-2.5 group cursor-pointer transition-opacity hover:opacity-85"
          title="메인 시작 페이지로 이동"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-500/25 transition-colors">
            <BookOpen className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold tracking-tight text-white leading-tight group-hover:text-blue-400 transition-colors">
              INU 기초교육원
            </h1>
            <p className="text-[11px] text-zinc-400 font-medium">교양 교과목 탐색</p>
          </div>
        </a>
      </div>

      {/* Category List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        <div className="px-2 pt-1 pb-0.5">
          <span className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
            Menu Navigation
          </span>
        </div>

        {COURSE_CATEGORIES.map((category) => {
          const isOpen = openCategories[category.name] ?? false
          const isCategoryActive = selectedCategory === category.name && !selectedSubcategory
          const Icon = CATEGORY_ICONS[category.name] || BookOpen

          return (
            <div
              key={category.name}
              className="rounded-lg bg-[#2a2a2a] border border-[#363636] overflow-hidden"
            >
              {/* 상위 메뉴: 이수구분 */}
              <div
                onClick={() => {
                  toggleCategory(category.name)
                  handleSelect(category.name)
                }}
                className={`w-full flex items-center justify-between px-3.5 py-3 cursor-pointer transition-all duration-150 ${
                  isCategoryActive
                    ? "bg-[#333333] text-white font-medium"
                    : "hover:bg-[#303030] text-zinc-200"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isCategoryActive ? "text-blue-400" : "text-zinc-400"
                    }`}
                  />
                  <span className="text-xs font-medium truncate">{category.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#1e1e1e] text-zinc-400 border border-[#3a3a3a]">
                    {category.subcategories.length}
                  </span>
                </div>

                <div className="flex items-center">
                  <ChevronRight
                    className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                      isOpen ? "rotate-90 text-zinc-200" : ""
                    }`}
                  />
                </div>
              </div>

              {/* 하위 메뉴: 이수영역 */}
              {isOpen && category.subcategories.length > 0 && (
                <div className="border-t border-[#333333] bg-[#222222] py-1.5 px-1.5 space-y-0.5">
                  {category.subcategories.map((sub) => {
                    const isSubActive =
                      selectedCategory === category.name && selectedSubcategory === sub

                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => handleSelect(category.name, sub)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors duration-150 text-left ${
                          isSubActive
                            ? "bg-zinc-100 text-zinc-900 font-semibold shadow-sm"
                            : "text-zinc-400 hover:text-zinc-100 hover:bg-[#2b2b2b]"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSubActive ? "bg-blue-500" : "bg-zinc-500"
                            }`}
                          />
                          <span className="truncate">{sub}</span>
                        </div>
                        {isSubActive && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700">
                            Active
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Footer / 관리자 버튼 (작고 흐릿하게 배치) */}
      <div className="p-3 border-t border-[#303030] flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsAdminModalOpen(true)}
          className="text-[11px] font-medium text-zinc-400 opacity-40 hover:opacity-100 hover:text-zinc-200 transition-all duration-200 cursor-pointer px-2 py-1 rounded hover:bg-[#2e2e2e]"
          title="관리자 인증"
        >
          관리자
        </button>
      </div>

      {/* 관리자 비밀번호 입력 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </aside>
  )
}
