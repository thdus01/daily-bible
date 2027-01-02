import { Icon, Mark } from './ui.jsx'
import { MARKS } from './lib/schedule.js'

// 오늘 화면의 밤 풍경. 오늘 분량을 읽을수록 달이 떠오릅니다.
export default function Hero({ date, dayLabel, title, done, total, mark, daily, dailyNoted, onDailyNote, message }) {
  const ratio = total ? done / total : 0
  const full = total > 0 && done === total
  return (
    <section className="hero relative -mx-5 overflow-hidden rounded-b-[2rem] text-white sm:mx-0 sm:rounded-[2rem]">
      <svg aria-hidden="true" className="absolute inset-x-0 top-0 h-3/5 w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" fill="#fff">
        {STARS.filter(([x, y]) => !daily || x > 300 || y < 40).map(([x, y, r, o]) => <circle key={x} cx={x} cy={y} r={r} opacity={o} />)}
      </svg>
      <span aria-hidden="true" className={`moon ${full ? 'moon-full' : ''}`} style={{ bottom: `${14 + ratio * 48}%` }} />
      <svg aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[46%] w-full" viewBox="0 0 400 120" preserveAspectRatio="none">
        <path fill="var(--hill-1)" d="M0 62C50 40 88 30 132 44s74 30 122 10 92-36 146-18v84H0z" />
        <path fill="var(--hill-2)" d="M0 84c46-18 92-16 142-2s98 14 146-4 78-18 112-10v52H0z" />
        <path fill="var(--hill-3)" d="M0 100c60-12 120-6 190 2s150 2 210-10v28H0z" />
      </svg>

      <div className="relative flex min-h-72 flex-col px-6 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-6 sm:px-8 sm:pt-8">
        <p className="text-sm text-white/85">{date}{dayLabel && <span className="text-white/70">, {dayLabel}</span>}</p>
        <h1 className={`mt-3 max-w-[78%] font-serif leading-tight font-bold text-balance ${title.length > 16 ? 'text-2xl' : 'text-[2.4rem]'}`}>{title}</h1>
        {mark && (
          <p className="mt-3 flex max-w-[78%] items-center gap-2 text-sm text-white/90">
            <Mark type={mark} onDark />{MARKS[mark].about}
          </p>
        )}
        {daily && (
          <div className="mt-5">
            <h2 className="text-[13px] font-semibold text-moonlight">오늘의 성구</h2>
            <p className="mt-0.5 max-w-[78%] font-serif text-[19px] leading-snug">{daily.ref}</p>
            <div className="-mb-2 flex gap-x-5 text-[13px] font-semibold text-moonlight">
              <a href={daily.url} target="_blank" rel="noreferrer" aria-label={`${daily.ref} 해설 읽기`} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg focus-visible:!outline-white">
                <Icon name="bible" className="size-4" />해설 읽기
              </a>
              <button onClick={onDailyNote} aria-label={`${daily.ref} ${dailyNoted ? '노트 이어 쓰기' : '노트 쓰기'}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg focus-visible:!outline-white">
                <Icon name="notes" className="size-4" />{dailyNoted ? '노트 이어 쓰기' : '노트 쓰기'}
              </button>
            </div>
          </div>
        )}
        <div className={`mt-auto ${daily ? 'pt-6' : 'pt-14'}`}>
          <p className="text-sm font-medium" aria-live="polite">{message}</p>
          {total > 0 && (
            <div aria-hidden="true" className="mt-2.5 flex gap-1.5">
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < done ? 'bg-white' : 'bg-white/25'}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// 글자와 겹치지 않도록 오른쪽과 아래쪽에 둡니다.
const STARS = [
  [34, 138, 0.9, 0.5], [92, 146, 0.8, 0.5], [151, 132, 1, 0.55], [204, 148, 0.7, 0.45], [262, 20, 0.9, 0.6],
  [283, 128, 0.8, 0.5], [306, 10, 1.1, 0.7], [322, 104, 0.9, 0.55], [348, 34, 0.8, 0.6], [362, 136, 1, 0.6],
  [374, 78, 1.2, 0.7], [390, 16, 0.9, 0.6],
]
