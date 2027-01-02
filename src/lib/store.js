import { useEffect, useRef, useState } from 'react'
import { connect } from './cloud.js'
import { HALF_KEY, isKey, keyOf, PSALM_119 } from './bible.js'
import { isDate } from './dates.js'
import { useSync } from './useSync.js'
import { hasContent, isLoss, keep, keepBefore, latest } from './vault.js'

const KEY = 'bible-reading-v1'
const DRAFT_KEY = 'bible-reading-draft-v1'

// 이전에 읽은 것으로 한꺼번에 표시한 장. 날짜별 기록에는 포함하지 않습니다.
export const PAST = 'past'

// 휴대폰용으로 빌드한 페이지인지 (npm run build:phone)
export const IS_CLOUD = import.meta.env?.MODE === 'phone'

const DEFAULT_START = '2027-01-01'

export const NOTE_FIELDS = [
  { id: 'feeling', label: '느낀점', hint: '읽으면서 마음에 와닿은 점' },
  { id: 'lesson', label: '여호와에 대해 배운 점', hint: '그분의 성품, 생각, 행동 방식' },
  { id: 'apply', label: '생활에 적용할 점', hint: '오늘 실천해 보고 싶은 것' },
  { id: 'research', label: '더 연구할 점', hint: '궁금한 점, 찾아볼 자료, 참조 성구' },
]

// 형식이 틀린 값은 버리고, 앱이 안전하게 쓸 수 있는 모양으로 맞춥니다.
export function normalize(raw) {
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  const str = (v) => (typeof v === 'string' ? v : '')
  const src = obj(raw)
  const settings = obj(src.settings)

  const read = Object.fromEntries(
    Object.entries(obj(src.read)).filter(([k, v]) => isKey(k) && (v === PAST || isDate(v))),
  )
  const log = Object.fromEntries(
    Object.entries(obj(src.log))
      .filter(([d, v]) => isDate(d) && Array.isArray(v))
      .map(([d, v]) => [d, v.filter(isKey)])
      .filter(([, v]) => v.length),
  )
  const notes = (Array.isArray(src.notes) ? src.notes : [])
    .filter((n) => n && isDate(n.date) && isKey(keyOf(n.book, n.chapter)))
    .map((n, i) => ({
      id: /^[\w-]{1,100}$/.test(n.id) ? n.id : `note-${i}`,
      date: n.date,
      book: Number(n.book),
      chapter: Number(n.chapter),
      ...(Number.isInteger(n.chapterTo) && n.chapterTo > n.chapter && isKey(keyOf(n.book, n.chapterTo)) && { chapterTo: n.chapterTo }),
      verse: str(n.verse),
      title: str(n.title),
      ...Object.fromEntries(NOTE_FIELDS.map((f) => [f.id, str(n[f.id])])),
    }))

  return {
    version: 1,
    read,
    log,
    notes,
    round: Number.isInteger(src.round) && src.round > 0 ? src.round : 1,
    settings: {
      startDate: isDate(settings.startDate) ? settings.startDate : DEFAULT_START,
    },
  }
}

// 저장된 것이 없거나 읽을 수 없으면 null을 돌려줍니다.
function load() {
  let text = null
  try {
    text = localStorage.getItem(KEY)
    if (!text) return null
    const raw = JSON.parse(text)
    if (!raw || typeof raw !== 'object') throw new Error()
    const data = normalize(raw)
    if (Array.isArray(raw.notes) && raw.notes.length > data.notes.length) setAside(text)
    return data
  } catch {
    if (text) setAside(text)
    return null
  }
}

// 읽을 수 없는 데이터는 덮어쓰기 전에 따로 보관합니다.
function setAside(text) {
  try {
    localStorage.setItem(`${KEY}-damaged`, text)
  } catch { /* 저장소를 쓸 수 없음 */ }
}

export const useStore = IS_CLOUD ? useCloudStore : useLocalStore

// 계정에 저장하고, 열려 있는 다른 기기와 바로 맞춥니다.
function useCloudStore() {
  const [data, setData] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [loadError, setLoadError] = useState('')
  const cloud = useRef(null)

  useEffect(() => {
    let stopped = false
    const slow = setTimeout(() => setLoadError('기록을 불러오는 데 시간이 걸리고 있습니다. 인터넷 연결을 확인해 주세요.'), 12000)
    const fail = () => {
      clearTimeout(slow)
      if (!stopped) setLoadError('기록에 연결하지 못했습니다. Claude에 로그인되어 있는지 확인하고 페이지를 새로 열어 주세요.')
    }
    ;(async () => {
      const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')])
      const uid = await user?.id()
      if (stopped) return
      if (!db || !uid) return fail()
      cloud.current = connect(db, uid, {
        onData: (next) => {
          clearTimeout(slow)
          setLoadError('')
          setData(next)
        },
        onSaveFailed: setSaveFailed,
        onError: fail,
      })
    })().catch(fail)
    return () => {
      stopped = true
      clearTimeout(slow)
      cloud.current?.stop()
    }
  }, [])

  return { data, setData: (next) => cloud.current?.change(next), saveFailed, loadError }
}

function useLocalStore() {
  const [data, setData] = useState(load)
  const [saveFailed, setSaveFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const previous = useRef(data)

  // 본 저장소가 비었거나 깨졌으면 사본에서 되살립니다. 확인이 끝날 때까지 빈 기록을 저장하지 않습니다.
  useEffect(() => {
    if (data) return
    let stopped = false
    const timeout = new Promise((resolve) => setTimeout(resolve, 5000))
    Promise.race([latest(), timeout])
      .catch(() => null)
      .then((copy) => {
        if (stopped) return
        const found = copy && normalize(copy.data)
        if (found && hasContent(found)) setNotice('저장된 기록이 지워져 있어서 자동 보관본으로 되살렸습니다.')
        setData(found || normalize(null))
      })
    return () => {
      stopped = true
    }
  }, [])

  useEffect(() => {
    if (!data) return
    const before = previous.current
    previous.current = data
    if (before && before !== data && isLoss(before, data)) keepBefore(before).catch(() => {})
    keep(data).catch(() => {})
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }, [data])

  // 다른 탭에서 바꾼 내용을 반영합니다.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      const next = load()
      if (next) setData(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const current = useRef(data)
  current.current = data
  const sync = useSync(!IS_CLOUD, data, {
    // 다른 탭에서 방금 바꾼 것까지 보도록 저장된 기록을 먼저 읽습니다.
    read: () => load() || current.current,
    write: (next) => {
      const clean = normalize(next)
      localStorage.setItem(KEY, JSON.stringify(clean))
      setData(clean)
    },
  })

  return { data, setData, saveFailed, sync, notice, clearNotice: () => setNotice('') }
}

export function useDraft(restored) {
  const [draft, setDraft] = useState(() => {
    try {
      const d = restored || JSON.parse(localStorage.getItem(DRAFT_KEY))
      const note = d && normalize({ notes: [d] }).notes[0]
      return note ? { ...note, isNew: !!d.isNew } : null
    } catch {
      return null
    }
  })
  // 페이지가 새 버전으로 바뀔 때 쓰던 노트를 넘겨줍니다.
  const latest = useRef(draft)
  latest.current = draft
  useEffect(() => {
    window.claude?.hot?.snapshot(() => ({ draft: latest.current }))
  }, [])
  useEffect(() => {
    try {
      if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
      else localStorage.removeItem(DRAFT_KEY)
    } catch { /* 본 저장소 쪽에서 안내합니다 */ }
  }, [draft])
  return [draft, setDraft]
}

/* ---- 상태 변경 (모두 새 객체를 돌려주는 순수 함수) ---- */

function dropFromLog(log, date, key) {
  const list = [...(log[date] || [])]
  const i = list.lastIndexOf(key)
  if (i < 0) return log
  list.splice(i, 1)
  const next = { ...log, [date]: list }
  if (!list.length) delete next[date]
  return next
}

export function toggleChapter(data, key, date) {
  const read = { ...data.read }
  if (read[key]) {
    const log = dropFromLog(data.log, read[key], key)
    delete read[key]
    return { ...data, read, log }
  }
  read[key] = date
  return { ...data, read, log: { ...data.log, [date]: [...(data.log[date] || []), key] } }
}

// 여러 장을 한꺼번에 읽은 것으로 표시합니다. 이미 읽은 장은 그대로 둡니다.
export const readKeys = (data, keys, date) =>
  keys.reduce((d, k) => (d.read[k] ? d : toggleChapter(d, k, date)), data)
export const unreadKeys = (data, keys) =>
  keys.reduce((d, k) => (d.read[k] ? toggleChapter(d, k) : d), data)

// 성경 화면에서는 시편 119편의 두 부분을 함께 바꿉니다.
export function toggleWhole(data, key, date) {
  const keys = key === PSALM_119 ? [PSALM_119, HALF_KEY] : [key]
  return data.read[key] ? unreadKeys(data, keys) : readKeys(data, keys, date)
}

export function markBookPast(data, book) {
  const read = { ...data.read }
  if (book.id === 19) read[HALF_KEY] ??= PAST
  for (let c = 1; c <= book.chapters; c++) read[keyOf(book.id, c)] ??= PAST
  return { ...data, read }
}

export function clearBook(data, book) {
  let next = book.id === 19 ? unreadKeys(data, [HALF_KEY]) : data
  for (let c = 1; c <= book.chapters; c++) {
    const key = keyOf(book.id, c)
    if (next.read[key]) next = toggleChapter(next, key)
  }
  return next
}

export const startNewRound = (data, today) => ({
  ...data,
  read: {},
  round: data.round + 1,
  settings: { ...data.settings, startDate: today },
})

export const saveNote = (data, draft) => {
  const [note] = normalize({ notes: [draft] }).notes
  return {
    ...data,
    notes: data.notes.some((n) => n.id === note.id)
      ? data.notes.map((n) => (n.id === note.id ? note : n))
      : [note, ...data.notes],
  }
}

export const newNote = (date, book = 1, chapter = 1) => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  isNew: true,
  date,
  book,
  chapter,
  verse: '',
  title: '',
  ...Object.fromEntries(NOTE_FIELDS.map((f) => [f.id, ''])),
})

export const newDailyNote = ({ date, book, chapter, verse }) => {
  const note = newNote(date, book, chapter)
  return { ...note, id: `daily-${date}-${note.id}`, verse }
}
