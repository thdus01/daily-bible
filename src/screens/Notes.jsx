import { useState } from 'react'
import { BOOKS, chaptersOf, labelOf, parseKey } from '../lib/bible.js'
import { indexOn, SCHEDULE } from '../lib/schedule.js'
import { NOTE_FIELDS } from '../lib/store.js'
import { Icon } from '../ui.jsx'
import NoteList, { refOf } from './NoteList.jsx'

export default function Notes({ data, today, writeNote, editNote }) {
  const [query, setQuery] = useState('')
  const [book, setBook] = useState(0)
  const [researchOnly, setResearchOnly] = useState(false)

  const q = query.trim().toLowerCase()
  const found = data.notes.filter(
    (n) =>
      (!book || n.book === book) &&
      (!researchOnly || n.research.trim()) &&
      (!q || [refOf(n), ...chaptersOf(n).map((c) => labelOf(n.book, c)), n.title, ...NOTE_FIELDS.map((f) => n[f.id])].join('\n').toLowerCase().includes(q)),
  )
  const usedBooks = BOOKS.filter((b) => b.id === book || data.notes.some((n) => n.book === b.id))

  const start = () => {
    const readToday = data.log[today]
    const key = readToday?.[readToday.length - 1] || SCHEDULE[indexOn(data.settings.startDate, today)]?.keys[0] || '1-1'
    writeNote(...parseKey(key))
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="title">연구 노트</h1>
        <button className="btn-primary" onClick={start}><Icon name="plus" />새 노트</button>
      </div>

      {data.notes.length === 0 ? (
        <p className="card mt-5 p-6 leading-relaxed text-muted">
          아직 노트가 없습니다. 오늘 읽은 내용에서 느낀점이나 더 알아보고 싶은 점을 적어 보세요.
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            <input type="search" className="field min-w-48 flex-[2]" placeholder="노트 검색" aria-label="노트 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="field min-w-32 flex-1" aria-label="책으로 거르기" value={book} onChange={(e) => setBook(Number(e.target.value))}>
              <option value={0}>모든 책</option>
              {usedBooks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <label className="mt-1 mb-3 flex min-h-11 items-center gap-2.5 text-sm">
            <input type="checkbox" className="size-5 accent-accent" checked={researchOnly} onChange={(e) => setResearchOnly(e.target.checked)} />
            더 연구할 점이 있는 노트만 보기
          </label>
          {found.length ? <NoteList notes={found} onOpen={editNote} /> : <p className="py-8 text-center text-muted">조건에 맞는 노트가 없습니다.</p>}
        </>
      )}
    </>
  )
}
