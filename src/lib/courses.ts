import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { Course } from "@/types/course"

/**
 * 배열을 랜덤하게 셔플하는 헬퍼 함수
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/**
 * 학문의기초 (기초교양 8개), 핵심교양 (8개), 심화교양 (8개)을 랜덤 추출
 */
export async function getRandomGroupedCourses() {
  // RLS 미설정/익명 읽기 권한 대비: SUPABASE_SERVICE_ROLE_KEY가 있으면 서버 사이드에서 안전하게 우선 사용
  let supabase
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    supabase = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )
  } else {
    supabase = await createServerClient()
  }

  // 1. 학문의 기초 (이수구분: 기초교양)
  const { data: basicData, error: basicErr } = await supabase
    .from("courses")
    .select("*")
    .eq("이수구분", "기초교양")

  // 2. 핵심교양
  const { data: coreData, error: coreErr } = await supabase
    .from("courses")
    .select("*")
    .eq("이수구분", "핵심교양")

  // 3. 심화교양
  const { data: advancedData, error: advancedErr } = await supabase
    .from("courses")
    .select("*")
    .eq("이수구분", "심화교양")

  if (basicErr) console.error("Error fetching basic courses:", basicErr)
  if (coreErr) console.error("Error fetching core courses:", coreErr)
  if (advancedErr) console.error("Error fetching advanced courses:", advancedErr)

  const basicCourses: Course[] = shuffleArray((basicData || []) as Course[]).slice(0, 8)
  const coreCourses: Course[] = shuffleArray((coreData || []) as Course[]).slice(0, 8)
  const advancedCourses: Course[] = shuffleArray((advancedData || []) as Course[]).slice(0, 8)

  return {
    basicCourses,
    coreCourses,
    advancedCourses,
  }
}
