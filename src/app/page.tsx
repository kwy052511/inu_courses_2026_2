import { HomeClient } from "@/components/HomeClient"
import { getRandomGroupedCourses } from "@/lib/courses"

export default async function Home() {
  const { basicCourses, coreCourses, advancedCourses } = await getRandomGroupedCourses()

  return (
    <HomeClient
      initialBasicCourses={basicCourses}
      initialCoreCourses={coreCourses}
      initialAdvancedCourses={advancedCourses}
    />
  )
}
