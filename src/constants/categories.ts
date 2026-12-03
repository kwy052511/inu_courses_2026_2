export interface CategoryMenuItem {
  name: string
  subcategories: string[]
}

/**
 * 이수구분(상위메뉴) 및 이수영역(하위메뉴) 고정 데이터
 * Supabase courses 테이블의 데이터에 기반하여 정적 정의되어 있습니다.
 */
export const COURSE_CATEGORIES: CategoryMenuItem[] = [
  {
    name: "핵심교양",
    subcategories: [
      "(핵심)INU세미나",
      "(핵심)과학기술",
      "(핵심)사회",
      "(핵심)예술체육",
      "(핵심)외국어",
      "(핵심)인문",
    ],
  },
  {
    name: "심화교양",
    subcategories: [
      "과학기술",
      "사회",
      "예술체육",
      "외국어",
      "인문",
    ],
  },
  {
    name: "기초교양",
    subcategories: [
      "학문의기초",
    ],
  },
]
