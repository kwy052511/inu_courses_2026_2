import "server-only"
import { createClient } from "@supabase/supabase-js"

/**
 * 서버 전용 Supabase 관리자 클라이언트
 * SUPABASE_SERVICE_ROLE_KEY를 사용하여 RLS를 우회하고 관리자 RPC를 호출합니다.
 * 'server-only' 패키지를 통해 클라이언트 번들에 절대 포함되지 않도록 보호됩니다.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase admin environment variables (URL or SERVICE_ROLE_KEY)")
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
