import { useEffect, useRef, useState } from 'react'
import { DailyBadge, DateField, Icon } from '../ui.jsx'
import { ask } from '../Confirm.jsx'
import { BOOKS, bookOf, jwUrl, labelOf, unitOf } from '../lib/bible.js'
import { dailyOf, dailyText } from '../lib/daily.js'
import { fullDate, isDate } from '../lib/dates.js'
import { IS_CLOUD, NOTE_FIELDS } from '../lib/store.js'
import { refOf } from '../lib/export.js'

const TEXT = ['title', ...NOTE_FIELDS.map((f) => f.id)]
const AUTO_GROW = globalThis.CSS?.supports?.('field-sizing', 'content')

// 쓰는 만큼 늘어나는 입력칸. 지원하지 않는 브라우저에서는 높이를 직접 맞춥니다.
function GrowingText({ value, ...props }) {
  const ref = useRef(null)
  useEffect(() => {
    if (AUTO_GROW) return
    ref.current.style.height = 'auto'
    ref.current.style.height = `${ref.current.scrollHeight}px`
  }, [value])
  return <textarea ref={ref} rows={2} value={value} className="note-input field-sizing-content min-h-16 resize-none leading-[1.8]" {...props} />
}

// 휴대폰의 뒤로가기 버튼을 누르면 앱이 꺼지지 않고 onBack이 불립니다.
function useBackButton(onBack) {
  const latest = useRef(onBack)
  latest.current = onBack
  useEffect(() => {
    const hold = () => {
      if (!history.state?.note) history.pushState({ note: true }, '')
    }
    const onPop = () => {
      hold()
      latest.current()
    }
    hold()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
}

export default function NoteEditor({ draft, original, today, setDraft, onClose, onSave, onDelete }) {
  const [placing, setPlacing] = useState(false)
  const first = useRef(null)
  const asking = useRef(false)
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))
  // 절은 한 장만 고른 노트에만 적습니다.
  const setChapters = (chapter, to) => set(to > chapter ? { chapter, chapterTo: to, verse: '' } : { chapter, chapterTo: undefined })
  const last = bookOf(draft.book).chapters
  const daily = dailyOf(draft) && dailyText(dailyOf(draft))
  const empty = TEXT.every((k) => !draft[k].trim())
  const dirty = original ? [...Object.keys(original), 'chapterTo'].some((k) => original[k] !== draft[k]) : !empty

  const back = async () => {
    if (!dirty) return onClose()
    if (asking.current) return
    asking.current = true
    const answer = empty
      ? await ask('내용을 모두 지웠습니다. 바꾼 내용을 저장하지 않고 나갈까요?', '저장 안 함')
      : await ask('저장하지 않은 내용이 있습니다.', '저장', '저장 안 함')
    asking.current = false
    if (answer === true && !empty) onSave()
    else if (answer) onClose()
  }
  const remove = async () => {
    if (await ask(IS_CLOUD ? '이 노트를 삭제할까요? 되돌릴 수 없습니다.' : '이 노트를 삭제할까요? 삭제하기 전 기록은 설정의 자동 보관에 남습니다.', '삭제')) onDelete()
  }
  useBackButton(back)

  return (
    <>
      <div role="toolbar" aria-label="노트 도구" className="sticky top-0 z-10 -mx-5 flex items-center gap-1 border-b border-line bg-bg px-2 pt-[calc(0.375rem+env(safe-area-inset-top))] pb-1.5 sm:mx-0 sm:px-0">
        <button type="button" className="icon-btn" aria-label="뒤로" title="뒤로" onClick={back}><Icon name="back" className="size-6" /></button>
        <h1 className="mr-auto truncate font-semibold">{original ? '노트 수정' : '새 노트'}</h1>
        {original && (
          <button type="button" className="icon-btn !text-danger" aria-label="노트 삭제" title="삭제" onClick={remove}><Icon name="trash" /></button>
        )}
        <a href={daily?.url || jwUrl(draft.book, draft.chapter)} target="_blank" rel="noreferrer" className="icon-btn" aria-label={`${labelOf(draft.book, draft.chapter)} jw.org에서 읽기`} title="jw.org에서 읽기">
          <Icon name="bible" />
        </a>
        <button type="button" className="btn-primary mr-2 ml-1 sm:mr-0" disabled={empty || !dirty} onClick={onSave}>저장</button>
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {dailyOf(draft) && <div className="mb-2"><DailyBadge /></div>}
          <p className="text-sm text-muted">{fullDate(draft.date)}</p>
          <p className="title mt-1">{refOf(draft)}</p>
        </div>
        {!dailyOf(draft) && (
          <button type="button" className="btn shrink-0" aria-expanded={placing} aria-controls="note-place" onClick={() => setPlacing(!placing)}>
            {placing ? '접기' : '구절·날짜'}
          </button>
        )}
      </div>

      {placing && (
        <div id="note-place" className="card mt-4 grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
          <label className="col-span-2 sm:col-span-1">
            <span className="label">책</span>
            <select className="field" value={draft.book} onChange={(e) => set({ book: Number(e.target.value), chapter: 1, chapterTo: undefined, verse: '' })}>
              {BOOKS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label>
            <span className="label">시작 {unitOf(draft.book)}</span>
            <select className="field" value={draft.chapter} onChange={(e) => setChapters(Number(e.target.value), draft.chapterTo)}>
              {Array.from({ length: last }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </label>
          <label>
            <span className="label">끝 {unitOf(draft.book)}</span>
            <select className="field" value={draft.chapterTo || draft.chapter} onChange={(e) => setChapters(draft.chapter, Number(e.target.value))}>
              {Array.from({ length: last - draft.chapter + 1 }, (_, i) => <option key={i} value={draft.chapter + i}>{draft.chapter + i}</option>)}
            </select>
          </label>
          <label>
            <span className="label">절 (선택)</span>
            <input className="field disabled:opacity-50" disabled={!!draft.chapterTo} placeholder={draft.chapterTo ? `한 ${unitOf(draft.book)}일 때만` : '예: 3-5'} value={draft.verse} onChange={(e) => set({ verse: e.target.value })} />
          </label>
          <label>
            <span className="label">날짜</span>
            <DateField required max={today} value={draft.date} onChange={(e) => isDate(e.target.value) && set({ date: e.target.value })} />
          </label>
        </div>
      )}

      <div className="card mt-4 overflow-hidden">
        <input
          className="note-input px-5 pt-5 pb-4 font-serif !text-xl font-bold"
          aria-label="제목 (선택)"
          placeholder="제목 (선택)"
          enterKeyHint="next"
          value={draft.title}
          onChange={(e) => set({ title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            first.current.querySelector('textarea').focus()
          }}
        />
        <div ref={first}>
          {NOTE_FIELDS.map((f) => (
            <label key={f.id} className="note-section">
              <span className="flex items-center gap-2 text-sm font-semibold text-accent"><Icon name={f.id} className="size-4.5" />{f.label}</span>
              <GrowingText placeholder={f.hint} value={draft[f.id]} onChange={(e) => set({ [f.id]: e.target.value })} />
            </label>
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-sm text-muted">쓰던 내용은 앱을 닫아도 남아 있습니다.</p>
    </>
  )
}
