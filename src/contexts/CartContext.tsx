"use client"

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/contexts/AuthContext"

export interface CartItem {
  id: string
  user_id: string
  course_id: number
  created_at: string
}

interface CartContextType {
  cartItems: CartItem[]
  cartCourseIds: Set<number>
  cartCount: number
  orderCompletedCount: number
  isLoading: boolean
  isInCart: (courseId: number | undefined) => boolean
  addToCart: (courseId: number, courseName?: string) => Promise<boolean>
  removeFromCart: (courseId: number, courseName?: string) => Promise<boolean>
  removeMultipleFromCart: (courseIds: number[]) => Promise<boolean>
  toggleCart: (courseId: number, courseName?: string) => Promise<boolean>
  refreshCart: () => Promise<void>
  refreshOrderCount: () => Promise<void>
  toastMessage: string | null
  showToast: (msg: string) => void
  isLoginModalOpen: boolean
  openLoginModal: () => void
  closeLoginModal: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [orderCompletedCount, setOrderCompletedCount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false)

  const supabase = useMemo(() => createClient(), [])

  // 토스트 메시지 헬퍼
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => {
      setToastMessage(null)
    }, 2500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  // 로그인 모달 열기/닫기
  const openLoginModal = useCallback(() => setIsLoginModalOpen(true), [])
  const closeLoginModal = useCallback(() => setIsLoginModalOpen(false), [])

  // 완료 주문 건수 조회
  const fetchCompletedOrderCount = useCallback(async (userId: string) => {
    try {
      const { count, error } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "completed")

      if (error) {
        console.error("Failed to fetch completed order count:", error)
        return
      }
      setOrderCompletedCount(count || 0)
    } catch (err) {
      console.error("Order count fetch error:", err)
    }
  }, [supabase])

  // 장바구니 목록 불러오기
  const fetchCartItems = useCallback(async (userId: string) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from("cart_items")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        console.error("Failed to fetch cart items:", error)
        return
      }
      setCartItems((data || []) as CartItem[])
    } catch (err) {
      console.error("Cart fetch error:", err)
    } finally {
      setIsLoading(false)
    }
  }, [supabase])

  // 로그인 상태 변화에 따른 장바구니 목록 및 완료 주문 건수 갱신 및 로그아웃 시 비우기
  useEffect(() => {
    if (user?.id) {
      fetchCartItems(user.id)
      fetchCompletedOrderCount(user.id)
    } else {
      setCartItems([])
      setOrderCompletedCount(0)
    }
  }, [user?.id, fetchCartItems, fetchCompletedOrderCount])

  // 외부에서 장바구니 새로고침이 필요할 때 호출
  const refreshCart = useCallback(async () => {
    if (user?.id) {
      await fetchCartItems(user.id)
      await fetchCompletedOrderCount(user.id)
    }
  }, [user?.id, fetchCartItems, fetchCompletedOrderCount])

  // 외부에서 완료 주문 건수만 새로고침할 때 호출
  const refreshOrderCount = useCallback(async () => {
    if (user?.id) {
      await fetchCompletedOrderCount(user.id)
    }
  }, [user?.id, fetchCompletedOrderCount])

  // 빠른 확인을 위한 Set
  const cartCourseIds = useMemo(() => {
    return new Set(cartItems.map((item) => Number(item.course_id)))
  }, [cartItems])

  const isInCart = useCallback(
    (courseId: number | undefined) => {
      if (courseId === undefined) return false
      return cartCourseIds.has(Number(courseId))
    },
    [cartCourseIds]
  )

  // 장바구니 담기
  const addToCart = useCallback(
    async (courseId: number, courseName?: string): Promise<boolean> => {
      if (!user) {
        openLoginModal()
        return false
      }

      try {
        const { data, error } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            course_id: courseId,
          })
          .select()
          .single()

        if (error) {
          if (error.code === "23505") {
            // 이미 담겨있음
            showToast(courseName ? `'${courseName}' 은(는) 이미 장바구니에 있습니다.` : "이미 장바구니에 있습니다.")
            return true
          }
          console.error("Error adding to cart:", error)
          showToast("장바구니 담기 실패: " + error.message)
          return false
        }

        if (data) {
          setCartItems((prev) => [data as CartItem, ...prev])
          showToast(courseName ? `'${courseName}' 장바구니에 담겼습니다.` : "장바구니에 담겼습니다.")
          return true
        }
        return false
      } catch (err) {
        console.error("Add to cart error:", err)
        return false
      }
    },
    [user, supabase, openLoginModal, showToast]
  )

  // 장바구니 빼기
  const removeFromCart = useCallback(
    async (courseId: number, courseName?: string): Promise<boolean> => {
      if (!user) {
        openLoginModal()
        return false
      }

      try {
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", user.id)
          .eq("course_id", courseId)

        if (error) {
          console.error("Error removing from cart:", error)
          showToast("장바구니 삭제 실패")
          return false
        }

        setCartItems((prev) => prev.filter((item) => Number(item.course_id) !== Number(courseId)))
        showToast(courseName ? `'${courseName}' 장바구니에서 제외되었습니다.` : "장바구니에서 제외되었습니다.")
        return true
      } catch (err) {
        console.error("Remove from cart error:", err)
        return false
      }
    },
    [user, supabase, openLoginModal, showToast]
  )

  // 장바구니 여러 개 선택 삭제
  const removeMultipleFromCart = useCallback(
    async (courseIds: number[]): Promise<boolean> => {
      if (!user || courseIds.length === 0) return false

      try {
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", user.id)
          .in("course_id", courseIds)

        if (error) {
          console.error("Error removing multiple from cart:", error)
          showToast("선택 삭제 실패")
          return false
        }

        const idSet = new Set(courseIds.map(Number))
        setCartItems((prev) => prev.filter((item) => !idSet.has(Number(item.course_id))))
        showToast(`${courseIds.length}개 과목이 장바구니에서 삭제되었습니다.`)
        return true
      } catch (err) {
        console.error("Remove multiple error:", err)
        return false
      }
    },
    [user, supabase, showToast]
  )

  // 토글 (담기 or 빼기)
  const toggleCart = useCallback(
    async (courseId: number, courseName?: string): Promise<boolean> => {
      if (!user) {
        openLoginModal()
        return false
      }
      if (isInCart(courseId)) {
        return await removeFromCart(courseId, courseName)
      } else {
        return await addToCart(courseId, courseName)
      }
    },
    [user, isInCart, addToCart, removeFromCart, openLoginModal]
  )

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCourseIds,
        cartCount: cartItems.length,
        orderCompletedCount,
        isLoading,
        isInCart,
        addToCart,
        removeFromCart,
        removeMultipleFromCart,
        toggleCart,
        refreshCart,
        refreshOrderCount,
        toastMessage,
        showToast,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
      }}
    >
      {children}

      {/* 하단 플로팅 토스트 메시지 */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-none">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900/90 dark:bg-zinc-100/95 text-white dark:text-zinc-900 text-xs font-semibold shadow-2xl backdrop-blur-md border border-zinc-700/50 dark:border-zinc-300">
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
