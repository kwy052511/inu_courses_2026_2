"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Search, LogIn, ShoppingCart, ReceiptText } from "lucide-react"
import { COURSE_CATEGORIES } from "@/constants/categories"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"
import { UserProfilePopover } from "./UserProfilePopover"

export interface SearchFilterState {
  category?: string
  subcategory?: string
  searchType: "courseName" | "professor"
  searchTerm: string
}

interface CourseHeaderSearchProps {
  onSearch?: (filter: SearchFilterState) => void
  onOpenLogin?: () => void
  onOpenCart?: () => void
  cartCount?: number
  orderCompletedCount?: number
}

export function CourseHeaderSearch({
  onSearch,
  onOpenLogin,
  onOpenCart,
  cartCount: propCartCount,
  orderCompletedCount: propOrderCompletedCount,
}: CourseHeaderSearchProps) {
  const router = useRouter()
  const { user } = useAuth()
  const cartContext = useCart()
  const cartCount = propCartCount !== undefined ? propCartCount : cartContext.cartCount
  const orderCompletedCount =
    propOrderCompletedCount !== undefined
      ? propOrderCompletedCount
      : cartContext.orderCompletedCount
  const [selectedGubun, setSelectedGubun] = useState<string>("")
  const [selectedYeongeok, setSelectedYeongeok] = useState<string>("")
  const [searchType, setSearchType] = useState<"courseName" | "professor">("courseName")
  const [searchTerm, setSearchTerm] = useState<string>("")

  // 선택된 이수구분에 해당하는 이수영역 하위 목록
  const currentCategory = COURSE_CATEGORIES.find((c) => c.name === selectedGubun)
  const availableYeongeoks = currentCategory ? currentCategory.subcategories : []

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (onSearch) {
      onSearch({
        category: selectedGubun || undefined,
        subcategory: selectedYeongeok || undefined,
        searchType,
        searchTerm,
      })
    }
  }

  return (
    <div className="w-full bg-white dark:bg-[#202020] border-b border-zinc-200 dark:border-zinc-800/80 px-8 py-4 sticky top-0 z-10 backdrop-blur-md bg-white/90 dark:bg-[#202020]/90">
      <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* 좌측: 검색 폼 영역 */}
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full flex flex-col md:flex-row items-center gap-2.5">
          {/* 상단/좌측 옵션 필터들 */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* 1. 이수구분 선택 */}
            <select
              value={selectedGubun}
              onChange={(e) => {
                setSelectedGubun(e.target.value)
                setSelectedYeongeok("")
              }}
              className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#282828] text-xs font-medium text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors cursor-pointer"
            >
              <option value="">이수구분 전체</option>
              {COURSE_CATEGORIES.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            {/* 2. 이수영역 선택 */}
            <select
              value={selectedYeongeok}
              onChange={(e) => setSelectedYeongeok(e.target.value)}
              disabled={!selectedGubun}
              className={`h-10 px-3 rounded-lg border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors cursor-pointer ${
                selectedGubun
                  ? "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#282828] text-zinc-800 dark:text-zinc-200"
                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50 text-zinc-400 cursor-not-allowed"
              }`}
            >
              <option value="">이수영역 전체</option>
              {availableYeongeoks.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            {/* 3. 검색 대상 옵션 (교과목명 / 교수명) */}
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value as "courseName" | "professor")}
              className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#2c2c2c] text-xs font-semibold text-blue-600 dark:text-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors cursor-pointer"
            >
              <option value="courseName">교과목명</option>
              <option value="professor">담당교수명</option>
            </select>
          </div>

          {/* 검색 인풋창 및 버튼 */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                searchType === "professor"
                  ? "교수명을 입력하세요 (예: 윤영규, 전혜수...)"
                  : "교과목명을 입력하세요 (예: 미학의이해, 일본어, 글쓰기...)"
              }
              className="w-full h-10 pl-10 pr-24 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#282828] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              검색
            </button>
          </div>
        </form>

        {/* 우측 상단: 주문내역, 장바구니 링크 및 로그인/프로필 팝오버 */}
        <div className="flex items-center gap-1.5 pl-2 md:border-l md:border-zinc-200 md:dark:border-zinc-800">
          {/* 주문내역 링크 (/orders 페이지로 이동, 미로그인 시 로그인 팝업) */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              if (!user) {
                onOpenLogin?.()
              } else {
                router.push("/orders")
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <div className="relative">
              <ReceiptText className="w-4 h-4" />
              {typeof orderCompletedCount === "number" && orderCompletedCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {orderCompletedCount}
                </span>
              )}
            </div>
            <span>주문내역</span>
          </button>

          {/* 장바구니 링크 (/cart 페이지로 이동, 미로그인 시 로그인 팝업) */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              if (!user) {
                onOpenLogin?.()
              } else if (onOpenCart) {
                onOpenCart()
              } else {
                router.push("/cart")
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <div className="relative">
              <ShoppingCart className="w-4 h-4" />
              {typeof cartCount === "number" && cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </div>
            <span>장바구니</span>
          </button>

          {/* 로그인 또는 사용자 프로필 */}
          {user ? (
            <UserProfilePopover />
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                onOpenLogin?.()
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>로그인</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
