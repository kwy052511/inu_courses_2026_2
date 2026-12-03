"use client"

import React, { useEffect, useState } from "react"
import Image from "next/image"
import { X, ShieldCheck } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  subtitle?: string
}

export function LoginModal({
  isOpen,
  onClose,
  title = "INU 기초교육원",
  subtitle = "로그인 후 이용 가능합니다",
}: LoginModalProps) {
  const { signInWithGoogle } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleGoogleClick = async () => {
    try {
      setIsSubmitting(true)
      await signInWithGoogle()
    } catch (err) {
      console.error("Google sign-in error:", err)
      alert("로그인 도중 오류가 발생했습니다.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      {/* 배경 오버레이 (클릭 시 닫기) */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* 모달 컨테이너 (메인 페이지 다크/라이트 테마 일관성 유지) */}
      <div className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-[#222222] border border-zinc-200/90 dark:border-zinc-800 shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute right-4 top-4 p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors z-20"
        >
          <X className="w-5 h-5" />
        </button>

        {/* 상단 Mascot 마스코트 이미지 영역 */}
        <div className="pt-8 pb-4 flex flex-col items-center justify-center bg-gradient-to-b from-blue-50/50 to-transparent dark:from-blue-950/20 dark:to-transparent">
          <div className="relative w-28 h-28 rounded-2xl overflow-hidden border border-zinc-200/70 dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-800 flex items-center justify-center">
            <Image
              src="/Mascot.jpg"
              alt="INU Mascot"
              width={112}
              height={112}
              priority
              className="object-cover w-full h-full"
            />
          </div>
          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-4 tracking-tight">
            {title}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {subtitle}
          </p>
        </div>

        {/* 본문: 단일 Google 로그인 버튼 영역 */}
        <div className="p-6 pt-2 space-y-4">
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white hover:bg-zinc-50 dark:bg-zinc-800/80 dark:hover:bg-zinc-800 text-sm font-semibold text-zinc-800 dark:text-zinc-100 transition-all shadow-sm hover:border-blue-500 hover:ring-1 hover:ring-blue-500 dark:hover:border-blue-400 dark:hover:ring-blue-400 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              /* 공식 Google 'G' 로고 SVG */
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>{isSubmitting ? "연결 중..." : "Google 계정으로 계속하기"}</span>
          </button>

          {/* 안내 메시지 */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
            <span>Google 인증을 통해 빠르고 안전하게 시작하세요</span>
          </div>
        </div>
      </div>
    </div>
  )
}
