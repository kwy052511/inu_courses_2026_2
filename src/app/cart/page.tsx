import { CartPageClient } from "@/components/CartPageClient"

export const metadata = {
  title: "수강신청 장바구니 - INU 기초교육원",
  description: "담아둔 교과목 목록과 총 학점 및 수강가격을 확인하세요.",
}

export default function CartPage() {
  return <CartPageClient />
}
