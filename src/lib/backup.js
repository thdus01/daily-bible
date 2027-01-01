import { addDays, isDate, toISO } from './dates.js'
import { IS_CLOUD } from './store.js'
import { hasContent } from './vault.js'

// 기기 밖에 두는 백업 파일
const KEY = 'bible-reading-backup-v1'
const EVERY = 14
const SNOOZE = 3

const status = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}
const mark = (patch) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...status(), ...patch }))
  } catch { /* 안내가 한 번 더 나올 뿐입니다 */ }
}

export const lastBackup = () => (isDate(status().at) ? status().at : null)
export const snooze = () => mark({ snooze: addDays(toISO(new Date()), SNOOZE) })

export function needsBackup(data, today) {
  if (IS_CLOUD || !hasContent(data)) return false
  if (status().snooze > today) return false
  const last = lastBackup()
  if (last) return addDays(last, EVERY) <= today
  // 한 번도 받지 않았다면 쓰기 시작한 지 사흘째부터 안내합니다.
  const dates = [...Object.keys(data.log), ...data.notes.map((n) => n.date)].sort()
  return !!dates.length && addDays(dates[0], 2) <= today
}

// 공유 기능은 .json을 받지 않는 브라우저가 많아 .txt로 보냅니다.
const textFile = (data, today) =>
  new File([JSON.stringify(data, null, 2)], `성경읽기-백업-${today}.txt`, { type: 'text/plain' })

export const canShare = () => {
  try {
    return !IS_CLOUD && !!navigator.canShare?.({ files: [new File(['{}'], 'a.txt', { type: 'text/plain' })] })
  } catch {
    return false
  }
}

// 보냈으면 true, 사용자가 취소했으면 false
export async function share(data, today) {
  try {
    await navigator.share({ files: [textFile(data, today)], title: '성경읽기 백업' })
  } catch (e) {
    if (e?.name === 'AbortError') return false
    throw e
  }
  mark({ at: today, snooze: null })
  return true
}

export async function download(data, today) {
  const filename = `성경읽기-백업-${today}.json`
  const json = JSON.stringify(data, null, 2)
  if (IS_CLOUD) {
    const downloads = await window.claude.use('downloads')
    await downloads.save({ filename, data: json })
    return
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  mark({ at: today, snooze: null })
}
