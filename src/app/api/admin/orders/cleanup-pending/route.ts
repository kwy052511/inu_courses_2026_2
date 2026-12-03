import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST() {
  try {
    const adminSupabase = createAdminClient()

    // 30분 전 시각 계산
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString()

    // 30분이 지난 pending 상태의 주문들을 failed로 업데이트
    const { data: updatedOrders, error: updateErr } = await adminSupabase
      .from("orders")
      .update({
        status: "failed",
        cancel_reason: "[시스템] 30분 결제 대기시간 초과 자동 만료",
      })
      .eq("status", "pending")
      .lt("created_at", thirtyMinutesAgo)
      .select("id, order_no")

    if (updateErr) {
      console.error("Cleanup pending orders error:", updateErr)
      return NextResponse.json(
        { code: "UPDATE_ERROR", message: "대기 주문 정리 중 오류가 발생했습니다: " + updateErr.message },
        { status: 500 }
      )
    }

    const cleanedCount = updatedOrders?.length || 0

    return NextResponse.json({
      success: true,
      message: `30분 초과된 결제대기 주문 ${cleanedCount}건을 'failed(결제실패)'로 정리했습니다.`,
      cleanedCount,
      cleanedOrders: updatedOrders || [],
    })
  } catch (err: any) {
    console.error("Cleanup pending orders exception:", err)
    return NextResponse.json(
      { code: "SERVER_ERROR", message: "서버 처리 중 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
