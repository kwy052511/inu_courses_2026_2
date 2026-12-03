"use client"

import React, { useState, useMemo } from "react"
import Image from "next/image"
import {
  Users,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ShoppingCart,
  CreditCard,
  Calendar,
  Clock,
  ArrowRight,
  ExternalLink,
} from "lucide-react"
import { AdminUserRow } from "@/lib/admin/users"
import { UserDetailSheet } from "./UserDetailSheet"

interface AdminUsersClientProps {
  initialUsers: AdminUserRow[]
}

type SortField = "created_at" | "total_spent"

export function AdminUsersClient({ initialUsers }: AdminUsersClientProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState<SortField>("created_at")
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null)

  const pageSize = 20

  // 1. 검색 필터링 (이름 / 이메일)
  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return initialUsers

    return initialUsers.filter((user) => {
      const matchName = user.full_name.toLowerCase().includes(term)
      const matchEmail = user.email.toLowerCase().includes(term)
      return matchName || matchEmail
    })
  }, [initialUsers, searchTerm])

  // 2. 정렬 (가입일순, 결제금액순)
  const sortedUsers = useMemo(() => {
    return [...filteredUsers].sort((a, b) => {
      if (sortBy === "total_spent") {
        return b.total_spent - a.total_spent
      }
      // 기본: 가입일 최신순
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [filteredUsers, sortBy])

  // 3. 페이지네이션 (20명 단위)
  const totalPages = Math.ceil(sortedUsers.length / pageSize) || 1
  const validPage = Math.min(Math.max(1, currentPage), totalPages)

  const paginatedUsers = useMemo(() => {
    const start = (validPage - 1) * pageSize
    return sortedUsers.slice(start, start + pageSize)
  }, [sortedUsers, validPage, pageSize])

  // 날짜 포맷 (YYYY.MM.DD)
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-"
    const d = new Date(dateStr)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `${yyyy}.${mm}.${dd}`
  }

  // 날짜+시간 포맷 (YYYY.MM.DD HH:mm)
  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return "-"
    const d = new Date(dateStr)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. 상단 타이틀 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                회원 관리
              </h2>
              <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                총 {sortedUsers.length}명
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              가입된 학생 회원 목록을 조회하고 상세 수강/주문 정보를 확인합니다. (조회 전용)
            </p>
          </div>
        </div>
      </div>

      {/* 2. 컨트롤 바 (검색창 + 정렬 셀렉트) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] shadow-sm">
        {/* 검색창 */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="이름 또는 이메일 검색..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181818] text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>

        {/* 정렬 드롭다운 */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>정렬:</span>
          </div>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortField)
              setCurrentPage(1)
            }}
            className="h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#282828] text-xs font-semibold text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors cursor-pointer"
          >
            <option value="created_at">가입일 최신순</option>
            <option value="total_spent">총 결제금액 높은순</option>
          </select>
        </div>
      </div>

      {/* 3. 회원 목록 테이블 */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202020] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#282828] text-zinc-500 dark:text-zinc-400 font-semibold">
                <th className="py-3.5 px-4 text-center w-14">프로필</th>
                <th className="py-3.5 px-3">이름</th>
                <th className="py-3.5 px-3">이메일</th>
                <th className="py-3.5 px-3">가입일</th>
                <th className="py-3.5 px-3">마지막 로그인</th>
                <th className="py-3.5 px-3 text-center">장바구니</th>
                <th className="py-3.5 px-3 text-center">결제완료</th>
                <th className="py-3.5 px-4 text-right">총 결제금액</th>
                <th className="py-3.5 px-3 text-center w-14">상세</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => setSelectedUser(user)}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 cursor-pointer transition-colors group"
                  >
                    {/* 프로필 사진 */}
                    <td className="py-3.5 px-4 text-center">
                      {user.avatar_url ? (
                        <Image
                          src={user.avatar_url}
                          alt={user.full_name}
                          width={32}
                          height={32}
                          className="w-8 h-8 rounded-full object-cover mx-auto border border-zinc-200 dark:border-zinc-700 shadow-2xs"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs mx-auto border border-blue-500/30">
                          {user.full_name.slice(0, 1) || "U"}
                        </div>
                      )}
                    </td>

                    {/* 이름 */}
                    <td className="py-3.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors whitespace-nowrap">
                      {user.full_name}
                    </td>

                    {/* 이메일 */}
                    <td className="py-3.5 px-3 text-zinc-600 dark:text-zinc-400 font-mono text-[11px] whitespace-nowrap">
                      {user.email}
                    </td>

                    {/* 가입일 */}
                    <td className="py-3.5 px-3 text-zinc-500 dark:text-zinc-400 font-mono whitespace-nowrap">
                      {formatDate(user.created_at)}
                    </td>

                    {/* 마지막 로그인 */}
                    <td className="py-3.5 px-3 text-zinc-500 dark:text-zinc-400 font-mono text-[11px] whitespace-nowrap">
                      {formatDateTime(user.last_sign_in_at)}
                    </td>

                    {/* 장바구니 과목 수 */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                        {user.cart_count}개
                      </span>
                    </td>

                    {/* 결제완료 주문 수 */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40">
                        {user.completed_orders_count}건
                      </span>
                    </td>

                    {/* 총 결제금액 */}
                    <td className="py-3.5 px-4 text-right font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {user.total_spent.toLocaleString()}원
                    </td>

                    {/* 상세 열기 아이콘 */}
                    <td className="py-3.5 px-3 text-center text-zinc-400 group-hover:text-blue-500 transition-colors">
                      <ExternalLink className="w-4 h-4 mx-auto" />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-zinc-400 text-xs">
                    조건에 해당하는 회원이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 페이지네이션 바 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#232323] text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              전체 {sortedUsers.length}명 중 {(validPage - 1) * pageSize + 1}-
              {Math.min(validPage * pageSize, sortedUsers.length)}명 표시
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={validPage === 1}
                aria-label="첫 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={validPage === 1}
                aria-label="이전 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <span className="px-3 font-semibold text-zinc-800 dark:text-zinc-200">
                {validPage} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={validPage === totalPages}
                aria-label="다음 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={validPage === totalPages}
                aria-label="마지막 페이지"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. 우측 회원 상세 Sheet */}
      <UserDetailSheet
        user={selectedUser}
        isOpen={selectedUser !== null}
        onClose={() => setSelectedUser(null)}
      />
    </div>
  )
}
