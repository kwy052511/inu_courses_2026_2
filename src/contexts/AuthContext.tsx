"use client"

import React, { createContext, useContext, useEffect, useState, useMemo } from "react"
import { createClient } from "@/lib/supabase/client"
import { User, Session } from "@supabase/supabase-js"

export interface UserProfile {
  id: string
  email?: string
  full_name?: string
  avatar_url?: string
}

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const supabase = useMemo(() => createClient(), [])

  // 유저 프로필 동기화 (public.users 테이블이 없는 경우에도 metadata로 폴백)
  const syncProfile = async (currentUser: User) => {
    try {
      const userMeta = currentUser.user_metadata || {}
      const basicProfile: UserProfile = {
        id: currentUser.id,
        email: currentUser.email,
        full_name: userMeta.full_name || userMeta.name || currentUser.email?.split("@")[0] || "사용자",
        avatar_url: userMeta.avatar_url || userMeta.picture || "",
      }

      setProfile(basicProfile)

      // Supabase users 테이블에 upsert 시도 (트리거가 설정되어 있어도 클라이언트에서 안전하게 확인/저장)
      const { data, error } = await supabase
        .from("users")
        .upsert({
          id: currentUser.id,
          email: currentUser.email,
          full_name: basicProfile.full_name,
          avatar_url: basicProfile.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (data && !error) {
        setProfile(data as UserProfile)
      }
    } catch (err) {
      console.warn("User profile sync warning:", err)
    }
  }

  useEffect(() => {
    let mounted = true

    // 1. 초기 세션 조회
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mounted) return
      setSession(currentSession)
      setUser(currentSession?.user ?? null)
      if (currentSession?.user) {
        syncProfile(currentSession.user)
      }
      setIsLoading(false)
    })

    // 2. Auth 상태 변화 리스너 등록
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!mounted) return
      setSession(currentSession)
      setUser(currentSession?.user ?? null)

      if (currentSession?.user) {
        await syncProfile(currentSession.user)
      } else {
        setProfile(null)
      }
      setIsLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  // Google OAuth 로그인 실행
  const signInWithGoogle = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback`,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    })
  }

  // 로그아웃 실행
  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setSession(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

/**
 * 전역 어디서나 로그인 여부 및 사용자 정보를 확인할 수 있는 훅
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
