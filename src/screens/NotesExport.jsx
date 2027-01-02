import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { dailyOf } from '../lib/daily.js'
import { fullDate } from '../lib/dates.js'
import { fieldsOf, fileName, notesText, ORDERS, refOf, saveText, sortNotes, summaryOf } from '../lib/export.js'
import { Segments } from '../ui.jsx'

// 노트 내보내기 창. 열려 있는 동안 인쇄하면 화면 대신 아래의 NotesPaper가 인쇄됩니다.
export default function NotesExport({ notes, scope, today, onClose }) {
  const [order, setOrder] = useState('date')
  const [message, setMessage] = useState('')
  const ref = useRef(null)
  const sorted = sortNotes(notes, order)

  useEffect(() => {
    const title = document.title
    ref.current.showModal()
    document.body.classList.add('print-notes')
    document.title = fileName(today) // PDF 파일 이름이 됩니다.
    // 인쇄할 글자의 글꼴을 미리 받아 둡니다.
    const text = notesText(notes, scope)
    for (const font of ['700 20px "Gowun Batang"', '400 14px "Pretendard Variable"']) document.fonts?.load(font, text).catch(() => {})
    return () => {
      document.body.classList.remove('print-notes')
      document.title = title
    }
  }, [])

  // 아이폰은 버튼을 누른 바로 그때 불러야 인쇄 창이 열립니다.
  const pdf = () => {
    setMessage('인쇄 창에서 “PDF로 저장”을 고르세요. 아이폰은 공유 버튼을 눌러 파일에 저장합니다. 창이 열리지 않으면 글 파일로 저장해 주세요.')
    window.print()
  }
  const text = async () => {
    try {
      if (await saveText(notesText(sorted, scope), today)) setMessage('글 파일로 저장했습니다.')
    } catch {
      setMessage('글 파일을 만들지 못했습니다.')
    }
  }

  return (
    <>
      <dialog
        ref={ref}
        aria-labelledby="export-title"
        onClose={onClose}
        onClick={(e) => e.target === e.currentTarget && ref.current.close()}
        className="mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-3xl bg-surface text-ink backdrop:bg-black/50 sm:mb-auto sm:rounded-3xl"
      >
        <div className="px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <h2 id="export-title" className="font-serif text-xl font-bold">노트 내보내기</h2>
          <p className="mt-1 text-sm text-muted">지금 보고 있는 노트 {notes.length}개를 저장합니다.</p>
          <p className="label mt-5">순서</p>
          <Segments label="순서" options={ORDERS} value={order} onChange={setOrder} />
          <div className="mt-6 grid gap-2.5">
            <button className="btn-primary" onClick={pdf}>PDF로 저장</button>
            <button className="btn" onClick={text}>글 파일로 저장</button>
            <button className="min-h-11 text-sm font-semibold text-muted" onClick={() => ref.current.close()}>닫기</button>
          </div>
          <p role="status" className="mt-2 text-sm leading-relaxed text-muted empty:hidden">{message}</p>
        </div>
      </dialog>
      {createPortal(<NotesPaper notes={sorted} scope={scope} />, document.body)}
    </>
  )
}

const NotesPaper = ({ notes, scope }) => (
  <div className="notes-paper" aria-hidden="true">
    <header>
      <h1>연구 노트</h1>
      <p>{summaryOf(notes, scope)}</p>
    </header>
    {notes.map((n) => (
      <article key={n.id}>
        <div className="head">
          <p className="meta"><span>{fullDate(n.date)}</span>{dailyOf(n) && <b>오늘의 성구</b>}</p>
          <h2>{n.title.trim() || refOf(n)}</h2>
          {n.title.trim() && <p className="ref">{refOf(n)}</p>}
        </div>
        {fieldsOf(n).map(([label, text]) => (
          <section key={label}>
            <h3>{label}</h3>
            <p>{text}</p>
          </section>
        ))}
      </article>
    ))}
  </div>
)
