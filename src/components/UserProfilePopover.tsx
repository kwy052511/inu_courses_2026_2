"use client"

import React, { useState } from "react"
import Image from "next/image"
import { useAuth } from "@/contexts/AuthContext"
import { LogOut, User as UserIcon, Mail } from "lucide-react"

export function UserProfilePopover() {
  const { profile, user, signOut } = useAuth()
  const [isOpen, setIsOpen] = useState(false)

  if (!user) return null

  const displayName = profile?.full_name || user.email?.split("@")[0] || "사용자"
  const displayEmail = profile?.email || user.email || ""
  const avatarUrl = profile?.avatar_url || ""

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* 사용자 프로필 사진 버튼 (호버 타깃) */}
      <button
        type="button"
        aria-label="사용자 메뉴"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 rounded-full border-2 border-transparent hover:border-blue-500 focus:outline-none transition-all cursor-pointer"
      >
        <div className="relative w-8 h-8 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center ring-1 ring-zinc-300 dark:ring-zinc-700 shadow-sm">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={displayName}
              width={32}
              height={32}
              className="w-full h-full object-cover"
            />
          ) : (
            <UserIcon className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
          )}
        </div>
      </button>

      {/* 호버 시 아래에 나타나는 팝오버 (signout 및 정보) */}
      {isOpen && (
        <div className="absolute right-0 top-full pt-2 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="w-56 rounded-xl bg-white dark:bg-[#252525] border border-zinc-200 dark:border-zinc-800 shadow-xl p-3 text-zinc-800 dark:text-zinc-200">
            {/* 프로필 정보 요약 */}
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
              <div className="relative w-9 h-9 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-700 flex-shrink-0 flex items-center justify-center">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    width={36}
                    height={36}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-zinc-400 truncate flex items-center gap-1 mt-0.5">
                  <Mail className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{displayEmail}</span>
                </p>
              </div>
            </div>

            {/* 로그아웃 버튼 (Sign Out) */}
            <div className="pt-2">
              <button
                type="button"
                onClick={async () => {
                  setIsOpen(false)
                  await signOut()
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>로그아웃 (Sign Out)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
