import { OrdersPageClient } from "@/components/OrdersPageClient"

export const metadata = {
  title: "주문내역 - INU 기초교육원",
  description: "수강신청 주문내역을 확인하세요.",
}

export default function OrdersPage() {
  return <OrdersPageClient />
}
