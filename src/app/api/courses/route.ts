import { NextResponse } from "next/server"
import { getCoursesByQuery } from "@/lib/courseQuery"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category") || undefined
  const subcategory = searchParams.get("subcategory") || undefined
  const searchType =
    (searchParams.get("searchType") as "courseName" | "professor") || "courseName"
  const searchTerm = searchParams.get("searchTerm") || undefined

  const courses = await getCoursesByQuery({
    category,
    subcategory,
    searchType,
    searchTerm,
  })

  return NextResponse.json({ courses })
}
