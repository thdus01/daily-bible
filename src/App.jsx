import { useState } from 'react'
import { useToday } from './lib/dates.js'
import { dailyOf } from './lib/daily.js'
import { IS_CLOUD, newDailyNote, newNote, saveNote, useDraft, useStore } from './lib/store.js'
import { ConfirmHost } from './Confirm.jsx'
import { Icon } from './ui.jsx'
import Today from './screens/Today.jsx'
import Bible from './screens/Bible.jsx'
import Notes from './screens/Notes.jsx'
import NoteEditor from './screens/NoteEditor.jsx'
import History from './screens/History.jsx'
import Settings from './screens/Settings.jsx'

const TABS = [
  ['today', '오늘'],
  ['bible', '성경'],
  ['notes', '노트'],
  ['history', '기록'],
  ['settings', '설정'],
]

export default function App({ restored }) {
  const { data, setData, saveFailed, loadError, sync, notice, clearNotice } = useStore()
  const [draft, setDraft] = useDraft(restored)
  const [tab, setTab] = useState('today')
  const [bookId, setBookId] = useState(null)
  const today = useToday()

  const writeNote = (book, chapter, date = today) => {
    setDraft(newNote(date, book, chapter))
    window.scrollTo(0, 0)
  }
  const editNote = (note) => {
    setDraft(note)
    window.scrollTo(0, 0)
  }
  // 그날의 성구 노트가 이미 있으면 이어서 씁니다.
  const writeDaily = (daily) => editNote(data.notes.find((n) => dailyOf(n) === daily.date) || newDailyNote(daily))
  const closeNote = () => {
    setDraft(null)
    // 노트를 열 때 더해 둔 방문 기록을 되돌립니다.
    if (history.state?.note) history.back()
  }
  const go = (id) => {
    setTab(id)
    setBookId(null)
    window.scrollTo(0, 0)
  }
  const props = { data, setData, today, writeNote, writeDaily, editNote }

  if (!data) {
    return (
      <p role="status" className="mx-auto flex min-h-dvh max-w-sm items-center justify-center px-6 text-center leading-relaxed text-muted">
        {loadError || '기록을 불러오는 중입니다.'}
      </p>
    )
  }

  return (
    <div className="min-h-dvh pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-12">
      <ConfirmHost />
      <header className={`mx-auto max-w-2xl items-center justify-between sm:px-5 sm:pt-6 sm:pb-5 ${draft ? 'hidden' : 'flex'}`}>
        <p className="hidden font-serif text-lg font-bold sm:block">매일 성경읽기</p>
        {!draft && (
          <nav
            aria-label="주 메뉴"
            className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] sm:static sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0"
          >
            {TABS.map(([id, name]) => (
              <button
                key={id}
                onClick={() => go(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-0.5 text-xs sm:min-h-11 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-3.5 sm:text-sm ${
                  tab === id ? 'font-bold text-accent sm:bg-soft' : 'text-muted hover:text-ink'
                }`}
              >
                <span className={`rounded-full px-4 py-0.5 sm:p-0 ${tab === id ? 'bg-soft sm:bg-transparent' : ''}`}><Icon name={id} /></span>
                {name}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className={`mx-auto max-w-2xl px-5 sm:pt-0 ${tab === 'today' || draft ? '' : 'pt-[calc(1.75rem+env(safe-area-inset-top))]'}`}>
        {loadError && <p role="alert" className="mt-4 mb-4 rounded-lg border border-danger p-3 text-sm text-danger">{loadError}</p>}
        {notice && (
          <p role="status" className="mt-4 mb-4 flex items-center justify-between gap-3 rounded-xl bg-soft py-1 pr-1 pl-4 text-sm">
            {notice}
            <button className="min-h-11 shrink-0 px-3 font-semibold text-accent" onClick={clearNotice}>확인</button>
          </p>
        )}
        {saveFailed && (
          <p role="alert" className="mt-4 mb-4 rounded-lg border border-danger p-3 text-sm text-danger">
            {IS_CLOUD
              ? '아직 저장하지 못한 내용이 있습니다. 인터넷 연결을 확인하고 이 화면을 열어 두세요. 연결되면 다시 저장합니다.'
              : '브라우저에 저장하지 못했습니다. 저장 공간이나 시크릿 모드 여부를 확인하고, 설정에서 백업 파일을 내려받아 주세요.'}
          </p>
        )}
        {draft ? (
          <NoteEditor
            key={draft.id}
            draft={draft}
            setDraft={setDraft}
            today={today}
            original={data.notes.find((n) => n.id === draft.id)}
            onClose={closeNote}
            onSave={() => {
              setData((d) => saveNote(d, draft))
              closeNote()
            }}
            onDelete={() => {
              setData((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== draft.id) }))
              closeNote()
            }}
          />
        ) : (
          <>
            {tab === 'today' && <Today {...props} />}
            {tab === 'bible' && <Bible {...props} bookId={bookId} setBookId={setBookId} />}
            {tab === 'notes' && <Notes {...props} />}
            {tab === 'history' && <History {...props} />}
            {tab === 'settings' && <Settings {...props} sync={sync} />}
          </>
        )}
      </main>
    </div>
  )
}
