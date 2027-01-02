import { useEffect, useState } from 'react'

const pad = (n) => String(n).padStart(2, '0')
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (iso, n) => {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}
export const isDate = (s) =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(fromISO(s)) === s

export const WEEK = ['일', '월', '화', '수', '목', '금', '토']
export const longDate = (iso) => {
  const d = fromISO(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`
}
export const fullDate = (iso) => `${iso.slice(0, 4)}년 ${longDate(iso)}`

// 앱을 켜 둔 채 자정이 지나도 날짜가 바뀌도록 합니다.
export function useToday() {
  const [today, setToday] = useState(() => toISO(new Date()))
  useEffect(() => {
    const tick = () => setToday(toISO(new Date()))
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return today
}

// 하늘 그림에 쓰는 시간대. index.html의 스플래시와 기준이 같아야 합니다.
export const timeOfDay = (h) => (h < 6 || h >= 20 ? 'night' : h < 8 ? 'morning' : h < 18 ? 'day' : 'evening')

// 앱을 켜 둔 채 시간이 지나도 하늘이 바뀌도록 합니다.
export function useTimeOfDay() {
  const [time, setTime] = useState(() => timeOfDay(new Date().getHours()))
  useEffect(() => {
    const tick = () => setTime(timeOfDay(new Date().getHours()))
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return time
}

// 오늘 아직 읽지 않았다면 어제까지의 연속 일수를 보여 줍니다.
export function streakOf(log, today) {
  let day = log[today]?.length ? today : addDays(today, -1)
  let n = 0
  while (log[day]?.length) {
    n++
    day = addDays(day, -1)
  }
  return n
}
