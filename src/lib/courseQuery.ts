import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { Course } from "@/types/course"

function getSupabase() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )
  }
  return createServerClient()
}

/**
 * 이수구분, 이수영역, 검색타입(교과목명/교수명), 검색어를 기반으로 교과목 목록 조회
 */
export async function getCoursesByQuery({
  category,
  subcategory,
  searchType = "courseName",
  searchTerm,
}: {
  category?: string
  subcategory?: string
  searchType?: "courseName" | "professor"
  searchTerm?: string
}): Promise<Course[]> {
  const supabase = await getSupabase()

  let query = supabase.from("courses").select("*")

  if (subcategory) {
    query = query.eq("이수영역", subcategory)
  } else if (category) {
    query = query.eq("이수구분", category)
  }

  if (searchTerm && searchTerm.trim()) {
    const trimmed = searchTerm.trim()
    if (searchType === "professor") {
      query = query.ilike("담당교수", `%${trimmed}%`)
    } else {
      query = query.ilike("교과목명", `%${trimmed}%`)
    }
  }

  const { data, error } = await query.order("순번", { ascending: true })

  if (error) {
    console.error("Error fetching courses by query:", error)
    return []
  }

  return (data || []) as Course[]
}
