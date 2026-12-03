import { Suspense } from "react"
import { PaymentFailClient } from "@/components/PaymentFailClient"

export const metadata = {
  title: "결제 실패 - INU 기초교육원",
  description: "결제 처리 중 문제가 발생했습니다.",
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-[#181818]">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PaymentFailClient />
    </Suspense>
  )
}
