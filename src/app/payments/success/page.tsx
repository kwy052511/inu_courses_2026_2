import { Suspense } from "react"
import { PaymentSuccessClient } from "@/components/PaymentSuccessClient"

export const metadata = {
  title: "결제 완료 - INU 기초교육원",
  description: "수강신청 결제가 성공적으로 완료되었습니다.",
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-[#181818]">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PaymentSuccessClient />
    </Suspense>
  )
}
