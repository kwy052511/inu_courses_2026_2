import { Suspense } from "react"
import { CheckoutPageClient } from "@/components/CheckoutPageClient"

export const metadata = {
  title: "주문 결제 - INU 기초교육원",
  description: "선택하신 교양 교과목 수강 결제를 진행합니다.",
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-[#181818]">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <CheckoutPageClient />
    </Suspense>
  )
}
