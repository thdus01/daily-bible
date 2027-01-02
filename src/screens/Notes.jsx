import { useState } from 'react'
import { bookOf, chaptersOf, labelOf, parseKey, SECTIONS } from '../lib/bible.js'
import { dailyOf } from '../lib/daily.js'
import { refOf } from '../lib/export.js'
import { indexOn, SCHEDULE } from '../lib/schedule.js'
import { IS_CLOUD, NOTE_FIELDS } from '../lib/store.js'
import { Icon, Segments } from '../ui.jsx'
import NoteList from './NoteList.jsx'
import NotesExport from './NotesExport.jsx'

const KINDS = [
  ['all', '전체', () => true],
  ['reading', '성경 읽기', (n) => !dailyOf(n)],
  ['daily', '오늘의 성구', (n) => !!dailyOf(n)],
]

export default function Notes({ data, today, writeNote, editNote }) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const [picked, setBook] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [researchOnly, setResearchOnly] = useState(false)

  const q = query.trim().toLowerCase()
  // 먼저 종류로 나누고, 책 고르기에는 그 안에 있는 책만 성경 순서로 보여 줍니다.
  const ofKind = data.notes.filter(KINDS.find(([id]) => id === kind)[2])
  const countOf = (id) => ofKind.filter((n) => n.book === id).length
  const book = countOf(picked) ? picked : 0
  const found = ofKind.filter(
    (n) =>
      (!book || n.book === book) &&
      (!researchOnly || n.research.trim()) &&
      (!q || [refOf(n), dailyOf(n) ? '오늘의 성구' : '', ...chaptersOf(n).map((c) => labelOf(n.book, c)), n.title, ...NOTE_FIELDS.map((f) => n[f.id])].join('\n').toLowerCase().includes(q)),
  )

  // 내보낸 파일 첫머리에 무엇을 골라 담았는지 적습니다.
  const scope = [kind !== 'all' && KINDS.find(([id]) => id === kind)[1], book && bookOf(book).name, researchOnly && '더 연구할 점이 있는 노트', q && `“${query.trim()}” 검색`].filter(Boolean).join(', ')

  const start = () => {
    const readToday = data.log[today]
    const key = readToday?.[readToday.length - 1] || SCHEDULE[indexOn(data.settings.startDate, today)]?.keys[0] || '1-1'
    writeNote(...parseKey(key))
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="title">연구 노트</h1>
        <div className="ml-auto flex gap-2">
          {!IS_CLOUD && data.notes.length > 0 && <button className="btn" disabled={!found.length} onClick={() => setExporting(true)}>내보내기</button>}
          <button className="btn-primary" onClick={start}><Icon name="plus" />새 노트</button>
        </div>
      </div>
      {exporting && found.length > 0 && <NotesExport notes={found} scope={scope} today={today} onClose={() => setExporting(false)} />}

      {data.notes.length === 0 ? (
        <p className="card mt-5 p-6 leading-relaxed text-muted">
          아직 노트가 없습니다. 오늘 읽은 내용에서 느낀점이나 더 알아보고 싶은 점을 적어 보세요.
        </p>
      ) : (
        <>
          <Segments label="노트 종류" className="mt-5" options={KINDS.map(([id, name, test]) => [id, name, data.notes.filter(test).length])} value={kind} onChange={setKind} />
          <div className="mt-3 flex flex-wrap gap-2">
            <input type="search" className="field min-w-40 flex-[2]" placeholder="노트 검색" aria-label="노트 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="field min-w-32 flex-1" aria-label="책으로 거르기" value={book} onChange={(e) => setBook(Number(e.target.value))}>
              <option value={0}>모든 책</option>
              {SECTIONS.map((s) => {
                const books = s.books.filter((b) => countOf(b.id))
                return books.length > 0 && (
                  <optgroup key={s.name} label={s.name}>
                    {books.map((b) => <option key={b.id} value={b.id}>{b.name} ({countOf(b.id)})</option>)}
                  </optgroup>
                )
              })}
            </select>
          </div>
          <label className="mt-1 mb-3 flex min-h-11 w-fit items-center gap-2.5 text-sm">
            <input type="checkbox" className="size-5 accent-accent" checked={researchOnly} onChange={(e) => setResearchOnly(e.target.checked)} />
            더 연구할 점이 있는 노트만 보기
          </label>
          {found.length ? <NoteList notes={found} onOpen={editNote} /> : <p className="py-8 text-center text-muted">조건에 맞는 노트가 없습니다.</p>}
        </>
      )}
    </>
  )
}
