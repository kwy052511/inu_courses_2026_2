import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { paymentKey, orderId, amount } = body

    if (!paymentKey || !orderId || amount === undefined || amount === null) {
      return NextResponse.json(
        { code: "INVALID_REQUEST", message: "필수 결제 승인 파라미터가 누락되었습니다." },
        { status: 400 }
      )
    }

    const numericAmount = Number(amount)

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

    // 2) orders 테이블에서 order_no = orderId이고 본인 주문인지 확인
    const { data: order, error: orderError } = await adminSupabase
      .from("orders")
      .select("id, user_id, order_no, total_price, status")
      .eq("order_no", orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "해당 주문을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    if (order.user_id !== user.id) {
      return NextResponse.json(
        { code: "FORBIDDEN", message: "본인의 주문만 결제 승인할 수 있습니다." },
        { status: 403 }
      )
    }

    // 3) DB의 total_price와 amount 검증 (금액 위변조 방지)
    if (Number(order.total_price) !== numericAmount) {
      return NextResponse.json(
        {
          code: "INVALID_AMOUNT",
          message: `주문 금액(${order.total_price}원)과 결제 요청 금액(${numericAmount}원)이 일치하지 않습니다.`,
        },
        { status: 400 }
      )
    }

    // 4) 이미 completed면 토스 승인 API를 중복 호출하지 않고 성공 응답 반환
    if (order.status === "completed") {
      return NextResponse.json({
        success: true,
        message: "이미 결제가 완료된 주문입니다.",
        orderId,
      })
    }

    // 5) https://api.tosspayments.com/v1/payments/confirm 에 승인 POST 요청
    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      console.error("TOSS_SECRET_KEY is not defined in environment variables.")
      return NextResponse.json(
        { code: "SERVER_CONFIG_ERROR", message: "결제 서버 설정에 오류가 있습니다." },
        { status: 500 }
      )
    }

    // 토스페이먼츠 시크릿 키는 'TOSS_SECRET_KEY:' 형태로 콜론을 포함하여 base64 인코딩
    const basicAuthToken = Buffer.from(`${tossSecretKey}:`).toString("base64")

    const tossResponse = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuthToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount: numericAmount,
      }),
    })

    const tossData = await tossResponse.json()

    // 7) 토스 승인 실패 시 처리: 토스 에러 응답 전달 및 주문 'failed' 처리
    if (!tossResponse.ok) {
      console.error("Toss Payments confirm failed:", tossData)

      // 주문 상태를 'failed'로 변경
      await adminSupabase
        .from("orders")
        .update({
          status: "failed",
          cancel_reason: tossData.message || "결제 승인 실패",
        })
        .eq("id", order.id)

      return NextResponse.json(
        {
          code: tossData.code || "PAYMENT_CONFIRM_FAILED",
          message: tossData.message || "결제 승인에 실패했습니다.",
          errorData: tossData,
        },
        { status: tossResponse.status }
      )
    }

    // 6) 승인 성공 시: 관리자 클라이언트로 complete_order_payment RPC 호출
    const paymentMethod = tossData.method || (tossData.easyPay ? `간편결제(${tossData.easyPay.provider})` : "카드")

    const { error: rpcError } = await adminSupabase.rpc("complete_order_payment", {
      p_order_no: orderId,
      p_payment_key: paymentKey,
      p_method: paymentMethod,
      p_amount: numericAmount,
    })

    if (rpcError) {
      console.error("complete_order_payment RPC error:", rpcError)
      return NextResponse.json(
        {
          code: "DB_UPDATE_ERROR",
          message: "결제는 승인되었으나 주문 완료 처리 중 오류가 발생했습니다: " + rpcError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "결제가 성공적으로 승인 및 완료되었습니다.",
      orderId,
      paymentData: tossData,
    })
  } catch (err: any) {
    console.error("Payment confirmation handler exception:", err)
    return NextResponse.json(
      { code: "INTERNAL_SERVER_ERROR", message: err.message || "결제 승인 처리 중 서버 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
