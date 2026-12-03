import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { orderNo, cancelReason } = body

    if (!orderNo) {
      return NextResponse.json(
        { code: "INVALID_REQUEST", message: "주문번호가 누락되었습니다." },
        { status: 400 }
      )
    }

    const reason = cancelReason?.trim() || "사용자 요청에 의한 결제 및 수강신청 취소"

    // 1) 로그인 사용자 확인
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { code: "UNAUTHORIZED", message: "로그인이 필요합니다." },
        { status: 401 }
      )
    }

    const adminSupabase = createAdminClient()

    // 2) orders 테이블에서 본인 주문이고 status='completed'이며 payment_key가 있는지 확인
    const { data: order, error: orderError } = await adminSupabase
      .from("orders")
      .select("id, user_id, order_no, status, payment_key, total_price")
      .eq("order_no", orderNo)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "해당 주문을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    if (order.user_id !== user.id) {
      return NextResponse.json(
        { code: "FORBIDDEN", message: "본인의 주문만 취소할 수 있습니다." },
        { status: 403 }
      )
    }

    if (order.status !== "completed") {
      return NextResponse.json(
        { code: "INVALID_STATUS", message: "완료(completed) 상태의 주문만 취소할 수 있습니다." },
        { status: 400 }
      )
    }

    if (!order.payment_key) {
      return NextResponse.json(
        { code: "NO_PAYMENT_KEY", message: "결제 키(paymentKey)가 없는 주문입니다." },
        { status: 400 }
      )
    }

    // 3) 토스페이먼츠 결제 취소 API 호출
    // POST https://api.tosspayments.com/v1/payments/{paymentKey}/cancel
    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      console.error("TOSS_SECRET_KEY is not defined in environment variables.")
      return NextResponse.json(
        { code: "SERVER_CONFIG_ERROR", message: "결제 서버 설정에 오류가 있습니다." },
        { status: 500 }
      )
    }

    const basicAuthToken = Buffer.from(`${tossSecretKey}:`).toString("base64")

    const tossResponse = await fetch(
      `https://api.tosspayments.com/v1/payments/${encodeURIComponent(order.payment_key)}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cancelReason: reason,
        }),
      }
    )

    const tossData = await tossResponse.json()

    // 4) 토스 결제 취소 실패 시 에러 반환
    if (!tossResponse.ok) {
      console.error("Toss Payments cancel failed:", tossData)
      return NextResponse.json(
        {
          code: tossData.code || "PAYMENT_CANCEL_FAILED",
          message: tossData.message || "토스페이먼츠 결제 취소에 실패했습니다.",
          errorData: tossData,
        },
        { status: tossResponse.status }
      )
    }

    // 5) 성공 시 관리자 클라이언트로 cancel_order_payment RPC 호출
    const { error: rpcError } = await adminSupabase.rpc("cancel_order_payment", {
      p_order_no: orderNo,
      p_reason: reason,
    })

    if (rpcError) {
      console.error("cancel_order_payment RPC error:", rpcError)
      return NextResponse.json(
        {
          code: "DB_UPDATE_ERROR",
          message: "결제는 취소되었으나 주문 상태 변경 중 오류가 발생했습니다: " + rpcError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "결제 및 수강신청이 성공적으로 취소되었습니다.",
      orderNo,
      tossData,
    })
  } catch (err: any) {
    console.error("Payment cancel handler exception:", err)
    return NextResponse.json(
      { code: "INTERNAL_SERVER_ERROR", message: err.message || "결제 취소 처리 중 서버 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
