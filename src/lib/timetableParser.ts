export type DayOfWeek = "월" | "화" | "수" | "목" | "금" | "토"

export const DAYS_OF_WEEK: DayOfWeek[] = ["월", "화", "수", "목", "금", "토"]

// 일반 1~9교시 + 야간 10~12교시 (야1~야3)
export const PERIODS = [
  { period: 1, label: "1교시", time: "09:00 ~ 09:50" },
  { period: 2, label: "2교시", time: "10:00 ~ 10:50" },
  { period: 3, label: "3교시", time: "11:00 ~ 11:50" },
  { period: 4, label: "4교시", time: "12:00 ~ 12:50" },
  { period: 5, label: "5교시", time: "13:00 ~ 13:50" },
  { period: 6, label: "6교시", time: "14:00 ~ 14:50" },
  { period: 7, label: "7교시", time: "15:00 ~ 15:50" },
  { period: 8, label: "8교시", time: "16:00 ~ 16:50" },
  { period: 9, label: "9교시", time: "17:00 ~ 17:50" },
  { period: 10, label: "야1교시", time: "18:00 ~ 18:50" },
  { period: 11, label: "야2교시", time: "18:55 ~ 19:45" },
  { period: 12, label: "야3교시", time: "19:50 ~ 20:40" },
]

export interface ParsedScheduleSlot {
  day: DayOfWeek
  period: number
  rawText?: string
}

/**
 * 교과목의 '시간표(교시)' 텍스트를 파싱하여 요일 및 교시 배열로 반환
 * 예: "[12-203:수(2)(3)(4)]" -> [{ day: "수", period: 2 }, { day: "수", period: 3 }, { day: "수", period: 4 }]
 * 예: "[12-403:월(7-8A)(8B-9)]" -> [{ day: "월", period: 7 }, { day: "월", period: 8 }, { day: "월", period: 9 }]
 * 예: "[15-212:목(야1)(야2)(야3)]" -> [{ day: "목", period: 10 }, { day: "목", period: 11 }, { day: "목", period: 12 }]
 */
export function parseCourseSchedule(raw?: string | null): ParsedScheduleSlot[] {
  if (!raw || !raw.trim()) return []

  const slots: ParsedScheduleSlot[] = []
  // [강의실:요일(교시)] 형식 분할
  const blocks = raw.match(/\[[^\]]+\]/g) || [raw]

  for (const block of blocks) {
    const colonIdx = block.indexOf(":")
    const content = colonIdx !== -1 ? block.slice(colonIdx + 1, -1) : block.replace(/^\[|\]$/g, "")

    // 요일(월/화/수/목/금/토) 및 뒤따르는 괄호 교시 캡처
    const dayMatches = content.matchAll(/([월화수목금토])\s*((?:\([^\)]+\))+)/g)

    for (const match of dayMatches) {
      const day = match[1] as DayOfWeek
      const periodsRaw = match[2]
      const parenItems = periodsRaw.match(/\(([^\)]+)\)/g) || []

      for (const item of parenItems) {
        const inner = item.replace(/^\(|\)$/g, "").trim()
        const periodNums: number[] = []

        if (/^\d+$/.test(inner)) {
          // 단일 숫자 (예: "1", "2")
          periodNums.push(parseInt(inner, 10))
        } else if (inner.startsWith("야")) {
          // 야간 교시 (예: "야1", "야1-2A")
          const numPart = inner.replace("야", "")
          if (/^\d+$/.test(numPart)) {
            periodNums.push(9 + parseInt(numPart, 10))
          } else if (numPart.includes("-")) {
            const [start, end] = numPart.split("-")
            const s = parseInt(start, 10)
            const e = parseInt(end, 10)
            if (!isNaN(s) && !isNaN(e)) {
              for (let p = Math.min(s, e); p <= Math.max(s, e); p++) {
                periodNums.push(9 + p)
              }
            } else if (!isNaN(s)) {
              periodNums.push(9 + s)
            }
          }
        } else if (inner.includes("-")) {
          // 범위 교시 (예: "7-8A", "8B-9", "4-5A")
          const [startStr, endStr] = inner.split("-")
          const s = parseInt(startStr, 10)
          const e = parseInt(endStr, 10)
          if (!isNaN(s) && !isNaN(e)) {
            for (let p = Math.min(s, e); p <= Math.max(s, e); p++) {
              periodNums.push(p)
            }
          } else if (!isNaN(s)) {
            periodNums.push(s)
          }
        }

        for (const p of periodNums) {
          if (p >= 1 && p <= 12) {
            slots.push({ day, period: p, rawText: inner })
          }
        }
      }
    }
  }

  // 중복 요일-교시 제거
  const uniqueSlots: ParsedScheduleSlot[] = []
  const seen = new Set<string>()

  for (const slot of slots) {
    const key = `${slot.day}-${slot.period}`
    if (!seen.has(key)) {
      seen.add(key)
      uniqueSlots.push(slot)
    }
  }

  return uniqueSlots
}

// 각 과목별 고유한 테마 색상 팔레트 (다크/라이트 모드 지원)
export const COURSE_COLOR_PALETTES = [
  {
    bg: "bg-blue-500/15 dark:bg-blue-500/25",
    border: "border-blue-500/40 dark:border-blue-500/50",
    text: "text-blue-700 dark:text-blue-300",
    subtext: "text-blue-600/80 dark:text-blue-400/80",
    dot: "bg-blue-500",
  },
  {
    bg: "bg-emerald-500/15 dark:bg-emerald-500/25",
    border: "border-emerald-500/40 dark:border-emerald-500/50",
    text: "text-emerald-700 dark:text-emerald-300",
    subtext: "text-emerald-600/80 dark:text-emerald-400/80",
    dot: "bg-emerald-500",
  },
  {
    bg: "bg-purple-500/15 dark:bg-purple-500/25",
    border: "border-purple-500/40 dark:border-purple-500/50",
    text: "text-purple-700 dark:text-purple-300",
    subtext: "text-purple-600/80 dark:text-purple-400/80",
    dot: "bg-purple-500",
  },
  {
    bg: "bg-amber-500/15 dark:bg-amber-500/25",
    border: "border-amber-500/40 dark:border-amber-500/50",
    text: "text-amber-700 dark:text-amber-300",
    subtext: "text-amber-600/80 dark:text-amber-400/80",
    dot: "bg-amber-500",
  },
  {
    bg: "bg-rose-500/15 dark:bg-rose-500/25",
    border: "border-rose-500/40 dark:border-rose-500/50",
    text: "text-rose-700 dark:text-rose-300",
    subtext: "text-rose-600/80 dark:text-rose-400/80",
    dot: "bg-rose-500",
  },
  {
    bg: "bg-indigo-500/15 dark:bg-indigo-500/25",
    border: "border-indigo-500/40 dark:border-indigo-500/50",
    text: "text-indigo-700 dark:text-indigo-300",
    subtext: "text-indigo-600/80 dark:text-indigo-400/80",
    dot: "bg-indigo-500",
  },
  {
    bg: "bg-teal-500/15 dark:bg-teal-500/25",
    border: "border-teal-500/40 dark:border-teal-500/50",
    text: "text-teal-700 dark:text-teal-300",
    subtext: "text-teal-600/80 dark:text-teal-400/80",
    dot: "bg-teal-500",
  },
  {
    bg: "bg-cyan-500/15 dark:bg-cyan-500/25",
    border: "border-cyan-500/40 dark:border-cyan-500/50",
    text: "text-cyan-700 dark:text-cyan-300",
    subtext: "text-cyan-600/80 dark:text-cyan-400/80",
    dot: "bg-cyan-500",
  },
]
