"use client"

import React, { useState } from "react"
import { Course } from "@/types/course"
import { CourseMenu } from "@/components/CourseMenu"
import { CourseHeaderSearch, SearchFilterState } from "@/components/CourseHeaderSearch"
import { CourseSection } from "@/components/CourseSection"
import { CourseListView } from "@/components/CourseListView"
import { LoginModal } from "@/components/LoginModal"
import { Sparkles, Layers, GraduationCap } from "lucide-react"
import { useCart } from "@/contexts/CartContext"

interface HomeClientProps {
  initialBasicCourses: Course[]
  initialCoreCourses: Course[]
  initialAdvancedCourses: Course[]
}

export function HomeClient({
  initialBasicCourses,
  initialCoreCourses,
  initialAdvancedCourses,
}: HomeClientProps) {
  const { cartCount, isLoginModalOpen, openLoginModal, closeLoginModal } = useCart()

  // 전체보기 및 검색결과 모드 상태
  const [viewMode, setViewMode] = useState<"home" | "list">("home")
  const [listTitle, setListTitle] = useState<string>("")
  const [listSubtitle, setListSubtitle] = useState<string>("")
  const [listCourses, setListCourses] = useState<Course[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(false)

  // 선택된 메뉴 상태 (검색어 입력 시 해제할 수 있도록 undefined 허용)
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>("핵심교양")
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | undefined>()

  // 공통 목록 로드 함수 (이수구분, 이수영역, 검색필터 통합)
  const fetchCoursesAndShowList = async ({
    category,
    subcategory,
    searchType,
    searchTerm,
    customTitle,
    customSubtitle,
  }: {
    category?: string
    subcategory?: string
    searchType?: "courseName" | "professor"
    searchTerm?: string
    customTitle?: string
    customSubtitle?: string
  }) => {
    setIsLoading(true)
    setViewMode("list")

    let title = customTitle
    if (!title) {
      if (searchTerm) {
        title = `검색 결과: "${searchTerm}"`
      } else {
        title = subcategory || category || "교과목 목록"
      }
    }

    let subtitle = customSubtitle
    if (!subtitle) {
      const parts: string[] = []
      if (category) parts.push(`이수구분: ${category}`)
      if (subcategory) parts.push(`이수영역: ${subcategory}`)
      if (searchTerm) {
        parts.push(
          `${searchType === "professor" ? "교수명" : "교과목명"} 검색: "${searchTerm}"`
        )
      }
      subtitle = parts.length > 0 ? parts.join(" | ") : "전체 교과목 목록"
    }

    setListTitle(title)
    setListSubtitle(subtitle)

    try {
      const params = new URLSearchParams()
      if (category) params.set("category", category)
      if (subcategory) params.set("subcategory", subcategory)
      if (searchType) params.set("searchType", searchType)
      if (searchTerm) params.set("searchTerm", searchTerm)

      const res = await fetch(`/api/courses?${params.toString()}`)
      const data = await res.json()
      setListCourses(data.courses || [])
    } catch (err) {
      console.error("Failed to load courses:", err)
      setListCourses([])
    } finally {
      setIsLoading(false)
    }
  }

  // 상단 검색 실행 핸들러
  const handleSearch = (filter: SearchFilterState) => {
    // 특정 검색어가 입력되면 사이드바에서 선택된 메뉴 해제
    if (filter.searchTerm && filter.searchTerm.trim()) {
      setSelectedCategory(undefined)
      setSelectedSubcategory(undefined)
    } else {
      setSelectedCategory(filter.category)
      setSelectedSubcategory(filter.subcategory)
    }

    fetchCoursesAndShowList({
      category: filter.category,
      subcategory: filter.subcategory,
      searchType: filter.searchType,
      searchTerm: filter.searchTerm,
    })
  }

  // 좌측 사이드바 메뉴 클릭 핸들러
  const handleMenuSelect = (category: string, subcategory?: string) => {
    setSelectedCategory(category)
    setSelectedSubcategory(subcategory)
    fetchCoursesAndShowList({
      category,
      subcategory,
      customTitle: subcategory || category,
      customSubtitle: subcategory
        ? `${category} > ${subcategory} 개설 교과목 전체`
        : `${category} 개설 교과목 전체`,
    })
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#181818] text-zinc-900 dark:text-zinc-100 font-sans">
      {/* 1. 좌측 사이드바 메뉴 */}
      <CourseMenu
        selectedCategory={selectedCategory}
        selectedSubcategory={selectedSubcategory}
        onSelect={handleMenuSelect}
      />

      {/* 2. 우측 메인 영역 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        {/* 우측 상단 검색창, 장바구니 링크 및 로그인 링크 */}
        <CourseHeaderSearch
          onSearch={handleSearch}
          onOpenLogin={openLoginModal}
          cartCount={cartCount}
        />

        {/* 본문 영역 */}
        <main className="flex-1 p-8 md:p-10 max-w-[1600px] w-full mx-auto pb-24">
          {viewMode === "list" ? (
            /* 전체 교과목 및 검색 결과 나열 뷰 (4개씩 6줄 = 24개 + 페이지네이션) */
            <CourseListView
              title={listTitle}
              subtitle={listSubtitle}
              courses={listCourses}
              isLoading={isLoading}
              onBackToHome={() => {
                setViewMode("home")
                setSelectedSubcategory(undefined)
              }}
            />
          ) : (
            /* 메인 추천 섹션 뷰 (각 4개씩 2줄 = 8개 랜덤) */
            <div className="space-y-12">
              {/* 섹션 1: 학문의 기초 (기초교양) */}
              <CourseSection
                title="학문의 기초"
                categoryName="기초교양"
                description="기초교양 영역의 추천 개설 교과목 (4개씩 2줄 랜덤 배치)"
                icon={<GraduationCap className="w-5 h-5 text-blue-500" />}
                courses={initialBasicCourses}
                onOpenMore={(cat) =>
                  fetchCoursesAndShowList({
                    category: cat,
                    customTitle: "학문의 기초 (기초교양)",
                    customSubtitle: "기초교양 개설 교과목 전체",
                  })
                }
              />

              {/* 섹션 2: 핵심교양 */}
              <CourseSection
                title="핵심교양"
                categoryName="핵심교양"
                description="다양한 학문 분야의 균형 잡힌 사고를 위한 핵심교양 과목"
                icon={<Sparkles className="w-5 h-5 text-blue-500" />}
                courses={initialCoreCourses}
                onOpenMore={(cat) =>
                  fetchCoursesAndShowList({
                    category: cat,
                    customTitle: "핵심교양",
                    customSubtitle: "핵심교양 개설 교과목 전체",
                  })
                }
              />

              {/* 섹션 3: 심화교양 */}
              <CourseSection
                title="심화교양"
                categoryName="심화교양"
                description="전문 지식 및 융합 역량을 함양하는 심화교양 과목"
                icon={<Layers className="w-5 h-5 text-purple-500" />}
                courses={initialAdvancedCourses}
                onOpenMore={(cat) =>
                  fetchCoursesAndShowList({
                    category: cat,
                    customTitle: "심화교양",
                    customSubtitle: "심화교양 개설 교과목 전체",
                  })
                }
              />
            </div>
          )}
        </main>
      </div>

      {/* 로그인 팝업 모달 (페이지 이동 없음) */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={closeLoginModal}
      />
    </div>
  )
}
