import { useState } from 'react'
import { addDays, fromISO, longDate, streakOf, WEEK } from '../lib/dates.js'
import { countChapters, jwUrlOf, parseKey, TOTAL, unitOf } from '../lib/bible.js'
import { dailyOf, dailyText } from '../lib/daily.js'
import { dateOf, dayTitle, indexOn, itemLabel, SCHEDULE, unreadOf } from '../lib/schedule.js'
import { readKeys, toggleChapter, unreadKeys } from '../lib/store.js'
import { canShare, download, needsBackup, share, snooze } from '../lib/backup.js'
import Hero from '../Hero.jsx'
import { Bar, CheckMark, Icon, Mark, percent } from '../ui.jsx'

const MISSED_SHOWN = 5

export default function Today({ data, setData, today, writeNote, writeDaily }) {
  const [ahead, setAhead] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [undo, setUndo] = useState(null)
  const [, refresh] = useState(0)

  const start = data.settings.startDate
  const index = indexOn(start, today)
  const plan = SCHEDULE[index]
  const left = plan ? unreadOf(data, plan).length : 0
  const readCount = countChapters(Object.keys(data.read))
  const streak = streakOf(data.log, today)
  const sunday = addDays(today, -fromISO(today).getDay())

  const missed = SCHEDULE.map((day, i) => ({ day, i })).filter(({ day, i }) => i < index && unreadOf(data, day).length)
  const shown = showAll ? missed : missed.slice(0, MISSED_SHOWN)
  const next = Math.max(0, index + 1)
  const upcoming = SCHEDULE.slice(next, next + ahead)

  const daily = dailyText(today)

  const markDay = (day, date) => {
    const keys = unreadOf(data, day)
    setData((d) => readKeys(d, keys, date))
    setUndo({ keys, title: dayTitle(day) })
  }

  let title
  let message
  if (readCount === TOTAL) {
    title = '성경 전체를 다 읽었습니다'
    message = `설정에서 ${data.round + 1}번째 통독을 시작할 수 있습니다.`
  } else if (index < 0) {
    title = `${longDate(start)}에 시작합니다`
    message = `첫날 분량은 ${dayTitle(SCHEDULE[0])}입니다.`
  } else if (!plan) {
    title = '계획표를 마쳤습니다'
    message = missed.length ? `밀린 부분이 ${missed.length}일분 남았습니다.` : ''
  } else {
    title = dayTitle(plan)
    message = left ? `${plan.keys.length}${unitOf(plan.parts[0].book)} 중 ${plan.keys.length - left}${unitOf(plan.parts[0].book)} 읽음` : '오늘 분량을 다 읽었습니다'
  }

  const dayList = (day) => (
    <ul className="card divide-y divide-line overflow-hidden">
      {day.keys.map((key) => {
        const on = !!data.read[key]
        const label = itemLabel(key)
        return (
          <li key={key} className="flex flex-wrap items-center pr-2">
            <button
              role="checkbox"
              aria-checked={on}
              onClick={() => setData((d) => toggleChapter(d, key, today))}
              className="flex min-h-16 min-w-40 flex-1 items-center gap-3.5 pl-4 text-left"
            >
              <CheckMark on={on} />
              <span className={`text-lg ${on ? 'text-muted' : 'font-semibold'}`}>{label}</span>
            </button>
            <a href={jwUrlOf(key)} target="_blank" rel="noreferrer" aria-label={`${label} jw.org에서 읽기`} className="icon-btn">
              <Icon name="bible" />
            </a>
            <button onClick={() => writeNote(...parseKey(key))} aria-label={`${label} 노트 쓰기`} className="icon-btn">
              <Icon name="notes" />
            </button>
          </li>
        )
      })}
    </ul>
  )

  return (
    <>
      <Hero
        date={longDate(today)}
        dayLabel={plan && `${SCHEDULE.length}일 중 ${index + 1}일째`}
        title={title}
        done={plan ? plan.keys.length - left : 0}
        total={plan ? plan.keys.length : 0}
        mark={plan?.mark}
        daily={daily}
        dailyNoted={data.notes.some((n) => dailyOf(n) === today)}
        onDailyNote={() => writeDaily(daily)}
        message={message}
      />
      <div className="mt-5" />

      {plan && dayList(plan)}
      {left > 1 && (
        <button className="btn-primary mt-3 w-full" onClick={() => setData((d) => readKeys(d, plan.keys, today))}>오늘 분량 모두 읽음</button>
      )}

      {upcoming.map((day, i) => (
        <section key={next + i} className="mt-6">
          <h2 className="mb-3 flex items-center gap-2 font-bold">{longDate(dateOf(start, next + i))} 분량 <Mark type={day.mark} /></h2>
          {dayList(day)}
        </section>
      ))}
      {!left && next + ahead < SCHEDULE.length && (
        <button className="btn mt-3 w-full" onClick={() => setAhead(ahead + 1)}>다음 날 분량 미리 읽기</button>
      )}

      {(missed.length > 0 || undo) && (
        <section className="mt-8">
          <h2 className="font-bold">밀린 부분{missed.length > 0 && ` ${missed.length}일분`}</h2>
          {missed.length > 0 && <p className="mt-1 mb-3 text-sm text-muted">이미 읽었다면 “그날 읽음”을 누르세요. 원래 날짜로 기록됩니다.</p>}
          {undo && (
            <p role="status" className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-soft py-1 pr-1 pl-4 text-sm">
              <span>{undo.title} 읽음으로 표시했습니다.</span>
              <button
                className="min-h-11 shrink-0 rounded-lg px-3 font-semibold text-accent"
                onClick={() => {
                  setData((d) => unreadKeys(d, undo.keys))
                  setUndo(null)
                }}
              >
                되돌리기
              </button>
            </p>
          )}
          {missed.length > 0 && (
            <ul className="card divide-y divide-line">
              {shown.map(({ day, i }) => {
                const date = dateOf(start, i)
                const rest = unreadOf(data, day).length
                return (
                  <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3 pr-2 pl-4">
                    <div className="mr-auto">
                      <p className="flex items-center gap-2 font-semibold">{dayTitle(day)} <Mark type={day.mark} /></p>
                      <p className="text-sm text-muted">{longDate(date)}{rest < day.keys.length && `, ${rest}개 남음`}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button className="btn" onClick={() => markDay(day, date)}>그날 읽음</button>
                      <button className="btn" onClick={() => markDay(day, today)}>오늘 읽음</button>
                      <a className="icon-btn" aria-label={`${dayTitle(day)} jw.org에서 읽기`} href={jwUrlOf(unreadOf(data, day)[0])} target="_blank" rel="noreferrer"><Icon name="bible" /></a>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {missed.length > MISSED_SHOWN && (
            <button className="btn mt-3 w-full" onClick={() => setShowAll(!showAll)}>{showAll ? '접기' : `${missed.length - MISSED_SHOWN}일분 더 보기`}</button>
          )}
        </section>
      )}

      {needsBackup(data, today) && (
        <section className="card mt-8 p-5">
          <h2 className="font-bold">백업할 때가 됐습니다</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">어떤 경우에도 기록과 노트를 되살릴 수 있도록 메일이나 드라이브에 백업 파일을 보관해 두세요.</p>
          <div className="mt-4 flex gap-2">
            <button className="btn-primary" onClick={() => (canShare() ? share : download)(data, today).catch(() => download(data, today)).finally(() => refresh((n) => n + 1))}>지금 백업</button>
            <button className="btn" onClick={() => { snooze(); refresh((n) => n + 1) }}>나중에</button>
          </div>
        </section>
      )}

      <section className="card mt-8 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-bold">이번 주</h2>
          <p className="text-sm text-muted">{streak ? <><strong className="text-base text-accent">{streak}일</strong> 연속 읽는 중</> : '오늘부터 시작해 보세요'}</p>
        </div>
        <ol className="mt-4 grid grid-cols-7 text-center">
          {WEEK.map((w, i) => {
            const day = addDays(sunday, i)
            const keys = data.log[day] || []
            return (
              <li key={w} className="flex flex-col items-center gap-2">
                <span className={`text-xs ${day === today ? 'font-bold text-accent' : 'text-muted'}`}>{w}</span>
                <span className={`flex size-9 items-center justify-center rounded-full text-sm font-bold ${keys.length ? 'bg-accent text-accent-ink' : 'bg-soft text-muted'} ${day === today ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''}`}>
                  {keys.length ? <>{countChapters(keys) || 1}<span className="sr-only">장 읽음</span></> : ''}
                </span>
              </li>
            )
          })}
        </ol>
        <div className="mt-6 border-t border-line pt-5">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-bold">{data.round}번째 통독</h2>
            <p className="text-sm text-muted">{readCount.toLocaleString()} / {TOTAL.toLocaleString()}장, <strong className="text-base text-accent">{percent(readCount, TOTAL)}%</strong></p>
          </div>
          <Bar value={readCount} max={TOTAL} label="전체 통독 진행" />
        </div>
      </section>
    </>
  )
}
