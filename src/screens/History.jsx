import { useState } from 'react'
import { bookOf, countChapters, parseKey, unitOf } from '../lib/bible.js'
import { fromISO, longDate, streakOf, toISO, WEEK } from '../lib/dates.js'
import { dateOf, dayShort, dayTitle, endDate, indexOn, MARKS, SCHEDULE, unreadOf } from '../lib/schedule.js'
import { Icon, Mark, NoteCorner } from '../ui.jsx'
import NoteList from './NoteList.jsx'

// 이어진 장은 "창세기 1-3장"처럼 묶습니다.
function ranges(keys) {
  const out = []
  const sorted = [...new Set(keys)].map(parseKey).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  for (const [b, c] of sorted) {
    const last = out[out.length - 1]
    if (last && last.b === b && c <= last.to + 1) last.to = c
    else out.push({ b, from: c, to: c })
  }
  return out.map((r) => `${bookOf(r.b).name} ${r.from}${r.to > r.from ? `-${r.to}` : ''}${unitOf(r.b)}`)
}

export default function History({ data, today, editNote }) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [picked, setPicked] = useState(today)
  const first = fromISO(`${month}-01`)
  const y = first.getFullYear()
  const m = first.getMonth()
  const size = new Date(y, m + 1, 0).getDate()
  const move = (n) => setMonth(toISO(new Date(y, m + n, 1)).slice(0, 7))

  const days = Object.keys(data.log)
  const start = data.settings.startDate
  const lastMonth = [endDate(start), today].sort()[1].slice(0, 7)
  const planOf = (day) => SCHEDULE[indexOn(start, day)]
  const isDone = (day) => {
    const plan = planOf(day)
    return plan ? !unreadOf(data, plan).length : !!data.log[day]
  }
  const monthPlans = SCHEDULE.filter((_, i) => dateOf(start, i).startsWith(month))
  const monthDone = monthPlans.filter((p) => !unreadOf(data, p).length).length
  const pickedPlan = planOf(picked)
  const noteDays = new Set(data.notes.map((n) => n.date))
  const readKeys = data.log[picked] || []
  const notes = data.notes.filter((n) => n.date === picked)
  const stats = [
    ['연속', `${streakOf(data.log, today)}일`],
    ['읽은 날', `${days.length}일`],
    ['읽은 장', `${days.reduce((s, d) => s + countChapters(data.log[d]), 0).toLocaleString()}장`],
    ['노트', `${data.notes.length}개`],
  ]

  return (
    <>
      <h1 className="title">기록</h1>
      <dl className="card mt-5 grid grid-cols-4 py-5 text-center">
        {stats.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="mt-1 text-xl font-bold text-accent">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="card mt-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <button className="icon-btn" aria-label="이전 달" onClick={() => move(-1)}><Icon name="left" /></button>
          <h2 className="text-center font-serif text-xl font-bold">
            {y}년 {m + 1}월
            <span className="block font-sans text-sm font-normal text-muted">{monthPlans.length ? `${monthPlans.length}일 중 ${monthDone}일분 읽음` : '계획 없음'}</span>
          </h2>
          <button className="icon-btn" aria-label="다음 달" disabled={month >= lastMonth} onClick={() => move(1)}><Icon name="right" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEK.map((w, i) => <span key={w} className={`py-1 text-sm ${i === 0 ? 'text-danger' : 'text-muted'}`}>{w}</span>)}
          {Array.from({ length: first.getDay() }, (_, i) => <span key={`x${i}`} />)}
          {Array.from({ length: size }, (_, i) => {
            const day = `${month}-${String(i + 1).padStart(2, '0')}`
            const done = isDone(day)
            const plan = planOf(day)
            return (
              <button
                key={day}
                aria-pressed={picked === day}
                aria-label={`${longDate(day)}${plan ? `, ${dayTitle(plan)}` : ''}${plan?.mark ? `, ${MARKS[plan.mark].name}` : ''}${done ? ', 읽음' : ''}${noteDays.has(day) ? ', 노트 있음' : ''}`}
                onClick={() => setPicked(day)}
                className={`relative flex min-h-16 min-w-0 flex-col items-center rounded-xl px-0.5 pt-2 pb-1.5 ${day === today && !done ? 'bg-soft' : ''} ${done ? 'bg-accent text-accent-ink' : 'hover:bg-soft'} ${picked === day ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''}`}
              >
                <span className="font-semibold">{i + 1}</span>
                {plan && dayShort(plan).map(([abbr, range]) => (
                  <span key={abbr} className={`block max-w-full text-[11px] leading-tight sm:text-xs ${done ? '' : 'text-muted'}`}>
                    <span className="block">{abbr}</span>
                    {range}
                  </span>
                ))}
                {plan?.mark && <Mark type={plan.mark} onFill={done} className="mt-1 size-2.5" />}
                {noteDays.has(day) && <NoteCorner />}
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-sm text-muted">색칠된 날은 그날 분량을 다 읽은 날, 모서리 표시는 노트를 쓴 날입니다.</p>
        <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
          {Object.entries(MARKS).map(([type, mark]) => {
            const marked = SCHEDULE.filter((d) => d.mark === type)
            return (
              <li key={type} className="flex items-center gap-2">
                <Mark type={type} />
                <span className="mr-auto">{mark.about}</span>
                <span className="shrink-0 text-muted">{marked.length}일분 중 {marked.filter((d) => !unreadOf(data, d).length).length}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-7">
        <h2 className="font-serif text-xl font-bold">{longDate(picked)}</h2>
        <dl className="mt-2 mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted">계획</dt>
          <dd className="flex items-center gap-2">{pickedPlan ? `${dayTitle(pickedPlan)}${unreadOf(data, pickedPlan).length ? '' : ' (다 읽음)'}` : '없음'}<Mark type={pickedPlan?.mark} /></dd>
          <dt className="text-muted">이날 읽음</dt>
          <dd>{readKeys.length ? ranges(readKeys).join(', ') : '없음'}</dd>
        </dl>
        <NoteList notes={notes} onOpen={editNote} />
      </section>
    </>
  )
}
