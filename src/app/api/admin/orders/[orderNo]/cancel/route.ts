import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(
  request: Request,
  context: { params: Promise<{ orderNo: string }> }
) {
  try {
    const { orderNo } = await context.params
    const body = await request.json()
    const { cancelReason } = body

    if (!orderNo) {
      return NextResponse.json(
        { code: "BAD_REQUEST", message: "주문번호가 필요합니다." },
        { status: 400 }
      )
    }

    const adminReasonText = `[관리자] ${cancelReason || "관리자 직권 취소"}`

    const adminSupabase = createAdminClient()

    // 1) 대상 주문 조회
    const { data: order, error: orderErr } = await adminSupabase
      .from("orders")
      .select("id, order_no, status, total_price, payment_key")
      .eq("order_no", orderNo)
      .single()

    if (orderErr || !order) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "해당 주문을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    if (order.status !== "completed") {
      return NextResponse.json(
        {
          code: "INVALID_STATUS",
          message: `결제완료(completed) 상태의 주문만 취소할 수 있습니다. (현재 상태: ${order.status})`,
        },
        { status: 400 }
      )
    }

    // 2) 토스 payment_key 가 있는 경우 토스 결제 취소 API 호출
    if (order.payment_key) {
      const tossSecretKey = process.env.TOSS_SECRET_KEY
      if (!tossSecretKey) {
        console.error("TOSS_SECRET_KEY is not defined in environment variables.")
        return NextResponse.json(
          { code: "SERVER_CONFIG_ERROR", message: "결제 서버 설정에 오류가 있습니다." },
          { status: 500 }
        )
      }

      const basicAuthToken = Buffer.from(`${tossSecretKey}:`).toString("base64")

      const tossRes = await fetch(
        `https://api.tosspayments.com/v1/payments/${encodeURIComponent(order.payment_key)}/cancel`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${basicAuthToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            cancelReason: adminReasonText,
          }),
        }
      )

      const tossData = await tossRes.json()

      if (!tossRes.ok) {
        console.error("Toss cancel API error:", tossData)
        return NextResponse.json(
          {
            code: tossData.code || "TOSS_CANCEL_FAILED",
            message: tossData.message || "토스페이먼츠 결제 취소에 실패했습니다.",
          },
          { status: tossRes.status }
        )
      }
    }

    // 3) Supabase cancel_order_payment RPC 호출하여 status='cancelled', cancelled_at, cancel_reason 저장
    const { error: rpcErr } = await adminSupabase.rpc("cancel_order_payment", {
      p_order_no: orderNo,
      p_reason: adminReasonText,
    })

    if (rpcErr) {
      console.error("cancel_order_payment RPC error:", rpcErr)
      return NextResponse.json(
        { code: "DB_RPC_ERROR", message: "주문 취소 DB 처리 중 오류가 발생했습니다: " + rpcErr.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "주문 및 결제가 성공적으로 관리자 취소되었습니다.",
      orderNo,
      cancelReason: adminReasonText,
    })
  } catch (err: any) {
    console.error("Admin order cancel exception:", err)
    return NextResponse.json(
      { code: "SERVER_ERROR", message: "관리자 취소 처리 중 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
