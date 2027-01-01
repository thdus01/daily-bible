import { useState } from 'react'
import { ask } from '../Confirm.jsx'
import { bookOf, chaptersOf, jwUrl, keyOf, labelOf, SECTIONS, unitOf } from '../lib/bible.js'
import { isDate } from '../lib/dates.js'
import { clearBook, markBookPast, toggleWhole } from '../lib/store.js'
import { DateField, Icon, NoteCorner } from '../ui.jsx'
import NoteList from './NoteList.jsx'

const countRead = (data, book) => {
  let n = 0
  for (let c = 1; c <= book.chapters; c++) if (data.read[keyOf(book.id, c)]) n++
  return n
}

export default function Bible(props) {
  const { data, bookId, setBookId } = props
  const open = (id) => {
    setBookId(id)
    window.scrollTo(0, 0)
  }
  if (bookId) return <Book key={bookId} {...props} book={bookOf(bookId)} onBack={() => open(null)} />

  return (
    <>
      <h1 className="title">성경</h1>
      <p className="mt-1 text-muted">책을 눌러 읽은 장을 체크하세요.</p>
      {SECTIONS.map((s) => (
        <section key={s.name} className="mt-7">
          <h2 className="mb-3 font-bold">{s.name}</h2>
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
            {s.books.map((b) => {
              const n = countRead(data, b)
              const full = n === b.chapters
              return (
                <li key={b.id}>
                  <button onClick={() => open(b.id)} className={`card relative flex h-32 w-full flex-col items-center justify-center overflow-hidden px-1 text-center transition-transform hover:-translate-y-0.5 motion-reduce:transform-none ${full ? 'text-accent-ink' : ''}`}>
                    {/* 읽은 만큼 아래에서부터 차오릅니다 */}
                    <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 ${full ? 'bg-accent' : 'bg-soft'}`} style={{ height: `${(n / b.chapters) * 100}%` }} />
                    <span aria-hidden="true" className={`relative font-serif text-3xl font-bold ${full ? '' : 'text-accent'}`}>{b.abbr}</span>
                    <span className="relative mt-1.5 text-[13px] leading-tight font-semibold">{b.name}</span>
                    <span className={`relative mt-0.5 text-xs ${full ? '' : 'text-muted'}`}>{full ? '다 읽음' : `${n} / ${b.chapters}${unitOf(b.id)}`}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}

function Book({ data, setData, today, writeNote, editNote, book, onBack }) {
  const [date, setDate] = useState(today)
  const [last, setLast] = useState(null)
  const unit = unitOf(book.id)
  const n = countRead(data, book)
  const notes = data.notes.filter((x) => x.book === book.id)
  const noted = new Set(notes.flatMap(chaptersOf))
  const validDate = isDate(date) && date <= today ? date : today

  return (
    <>
      <button onClick={onBack} className="-ml-3 inline-flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2 text-sm font-semibold text-accent hover:bg-soft"><Icon name="left" />책 목록</button>
      <h1 className="title mt-1">{book.name}</h1>
      <p className="mt-1 mb-4 text-muted">{book.chapters}{unit} 중 {n}{unit} 읽음</p>

      <label className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold">읽은 날짜</span>
        <DateField value={date} max={today} onChange={(e) => setDate(e.target.value)} className="!w-44" />
      </label>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
        {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => {
          const key = keyOf(book.id, c)
          const on = !!data.read[key]
          return (
            <button
              key={c}
              role="checkbox"
              aria-checked={on}
              aria-label={`${c}${unit}${noted.has(c) ? ', 노트 있음' : ''}`}
              onClick={() => {
                setData((d) => toggleWhole(d, key, validDate))
                setLast(c)
              }}
              className={`relative min-h-13 rounded-2xl font-semibold transition-colors ${on ? 'bg-accent text-accent-ink' : 'bg-surface [box-shadow:var(--shadow)] hover:bg-soft'}`}
            >
              {c}
              {noted.has(c) && <NoteCorner />}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-sm text-muted">모서리가 표시된 {unit}에는 노트가 있습니다.</p>

      {last && (
        <div className="card mt-4 flex flex-wrap items-center gap-2 p-3">
          <p className="mr-auto pl-1 font-semibold">{labelOf(book.id, last)}</p>
          <a className="btn" href={jwUrl(book.id, last)} target="_blank" rel="noreferrer">읽기</a>
          <button className="btn-primary" onClick={() => writeNote(book.id, last, validDate)}>노트 쓰기</button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {n < book.chapters && (
          <button className="btn" onClick={() => setData((d) => markBookPast(d, book))}>전에 다 읽은 책으로 표시</button>
        )}
        {n > 0 && (
          <button
            className="btn"
            onClick={async () => {
              if (await ask(`${book.name}의 읽기 체크를 모두 지울까요? 날짜별 기록에서도 빠집니다. 노트는 그대로 남습니다.`, '지우기')) setData((d) => clearBook(d, book))
            }}
          >
            체크 모두 지우기
          </button>
        )}
      </div>

      {notes.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-bold">{book.name} 노트</h2>
          <NoteList notes={notes} onOpen={editNote} />
        </section>
      )}
    </>
  )
}
