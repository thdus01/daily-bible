import { fullDate } from '../lib/dates.js'
import { dailyOf } from '../lib/daily.js'
import { refOf } from '../lib/export.js'
import { NOTE_FIELDS } from '../lib/store.js'
import { DailyBadge } from '../ui.jsx'

export default function NoteList({ notes, onOpen }) {
  const sorted = [...notes].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <ul className="space-y-3">
      {sorted.map((n) => (
        <li key={n.id}>
          <button onClick={() => onOpen(n)} className="card block w-full p-5 text-left transition-transform hover:-translate-y-0.5 motion-reduce:transform-none">
            {/* 성구 노트는 날짜를 표시와 같은 줄에 둡니다. */}
            {dailyOf(n) && (
              <span className="mb-2.5 flex items-center justify-between gap-3">
                <DailyBadge />
                <span className="text-sm text-muted">{fullDate(n.date)}</span>
              </span>
            )}
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-serif text-xl font-bold">{n.title || refOf(n)}</span>
              {!dailyOf(n) && <span className="text-sm text-muted">{fullDate(n.date)}</span>}
            </span>
            {n.title && <span className="block text-sm text-muted">{refOf(n)}</span>}
            {NOTE_FIELDS.filter((f) => n[f.id]).map((f) => (
              <span key={f.id} className="mt-3.5 block">
                <span className="block text-sm font-semibold text-accent">{f.label}</span>
                <span className="line-clamp-3 whitespace-pre-line leading-relaxed">{n[f.id]}</span>
              </span>
            ))}
          </button>
        </li>
      ))}
    </ul>
  )
}
