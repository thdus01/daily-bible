import { labelOf } from './bible.js'
import { canShare } from './backup.js'
import { dailyOf } from './daily.js'
import { fullDate, longDate } from './dates.js'
import { NOTE_FIELDS } from './store.js'

// 읽거나 인쇄하려고 노트를 꺼내는 기능. 앱으로 되살리는 백업은 backup.js에 있습니다.
export const ORDERS = [['date', '날짜순'], ['bible', '성경 순서']]

const byPlace = (a, b) => a.book - b.book || a.chapter - b.chapter || (parseInt(a.verse, 10) || 0) - (parseInt(b.verse, 10) || 0)
const byDate = (a, b) => a.date.localeCompare(b.date)
export const sortNotes = (notes, order) =>
  [...notes].sort((a, b) => (order === 'bible' ? byPlace(a, b) || byDate(a, b) : byDate(a, b) || byPlace(a, b)))

export const refOf = (n) => labelOf(n.book, n.chapter, n.chapterTo) + (n.verse ? ` ${n.verse}절` : '')
export const fieldsOf = (n) => NOTE_FIELDS.filter((f) => n[f.id].trim()).map((f) => [f.label, n[f.id].trim()])

// '오늘의 성구, 2027년 1월 1일 ~ 1월 4일, 노트 6개'
export function summaryOf(notes, scope) {
  const dates = notes.map((n) => n.date).sort()
  const [first, last] = [dates[0], dates[dates.length - 1]]
  const day = (d) => fullDate(d).replace(/ .요일$/, '')
  const end = first.slice(0, 4) === last.slice(0, 4) ? longDate(last).replace(/ .요일$/, '') : day(last)
  return [scope, first === last ? day(first) : `${day(first)} ~ ${end}`, `노트 ${notes.length}개`].filter(Boolean).join(', ')
}

export function notesText(notes, scope) {
  const one = (n) => [
    [fullDate(n.date), dailyOf(n) && '오늘의 성구'].filter(Boolean).join(', '),
    n.title.trim() ? `${n.title.trim()} (${refOf(n)})` : refOf(n),
    ...fieldsOf(n).map(([label, text]) => `\n[${label}]\n${text}`),
  ].join('\n')
  const line = `\n\n${'-'.repeat(30)}\n\n`
  return `연구 노트\n${summaryOf(notes, scope)}${line}${notes.map(one).join(line)}\n`
}

export const fileName = (today) => `연구노트-${today}`

// 휴대폰에서는 공유 창으로 보내고, PC에서는 내려받습니다. 사용자가 취소하면 false입니다.
export async function saveText(text, today) {
  // 오래된 프로그램에서도 한글과 줄바꿈이 깨지지 않게 합니다.
  const file = new File(['\ufeff', text.replace(/\r?\n/g, '\r\n')], `${fileName(today)}.txt`, { type: 'text/plain' })
  if (canShare() && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file], title: '연구 노트' })
      return true
    } catch (e) {
      if (e?.name === 'AbortError') return false
      throw e
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
