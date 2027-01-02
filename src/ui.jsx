const ICONS = {
  today: <><path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0" /><path d="M12 5v3M4.6 9.6l1.9 1.6M19.4 9.6l-1.9 1.6" /></>,
  bible: <path d="M12 6.5C9.8 4.9 6.6 4.4 3 4.8v13.4c3.6-.4 6.8.1 9 1.8 2.2-1.7 5.4-2.2 9-1.8V4.8c-3.6-.4-6.8.1-9 1.7zm0 0V20" />,
  notes: <path d="M4 20l1-4.5L16.2 4.3a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19 4 20zM14 6.5l3.5 3.5" />,
  history: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  settings: <path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9M15.2 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM8.8 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z" />,
  left: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  right: <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  back: <path d="M20 12H4.5M11 5l-7 7 7 7" />,
  trash: <path d="M4 6.5h16M9 6.5V4.8A1.3 1.3 0 0 1 10.300 3.500h3.400A1.300 1.300 0 0 1 15 4.800v1.700M6 6.500l.9 12.200a2 2 0 0 0 2 1.800h6.200a2 2 0 0 0 2-1.800L18 6.500M10 10.500v6M14 10.500v6" />,
  feeling: <path d="M12 20S3.500 15 3.500 9.200A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.500C20.500 15 12 20 12 20z" />,
  lesson: <path d="M12 3.500l2.500 5.400 5.900.7-4.400 4 1.200 5.900L12 16.600l-5.200 2.900L8 13.600l-4.400-4 5.900-.7z" />,
  apply: <><circle cx="12" cy="12" r="8.500" /><path d="M8 12.300l2.800 2.800L16 9.700" /></>,
  research: <><circle cx="10.800" cy="10.800" r="6.300" /><path d="M15.500 15.500L20.500 20.500" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
}

export const Icon = ({ name, className = 'size-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {ICONS[name]}
  </svg>
)

export function CheckMark({ on, className = 'size-7' }) {
  return (
    <span
      aria-hidden="true"
      className={`${className} inline-flex shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
        on ? 'border-accent bg-accent text-accent-ink' : 'border-muted/60'
      }`}
    >
      {on && (
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8.5l3.2 3.2L13 5" />
        </svg>
      )}
    </span>
  )
}

// 계획표의 빨간 마름모 / 파란 동그라미. onFill은 색칠된 칸 위에 놓일 때 씁니다.
export function Mark({ type, onFill = false, onDark = false, className = 'size-3' }) {
  if (!type) return null
  const color = onDark ? (type === 'red' ? 'text-[#ff8f88]' : 'text-[#7cc8ff]') : type === 'red' ? (onFill ? 'text-mark-red-on' : 'text-mark-red') : onFill ? 'text-mark-blue-on' : 'text-mark-blue'
  return (
    <svg viewBox="0 0 12 12" role="img" aria-label={type === 'red' ? '빨간 마름모' : '파란 동그라미'} className={`${className} ${color} inline-block shrink-0`} fill="currentColor">
      {type === 'red' ? <path d="M6 0l4.5 6L6 12 1.5 6z" /> : <circle cx="6" cy="6" r="4.8" />}
    </svg>
  )
}

// 몇 가지 중 하나를 고르는 탭. options: [id, 이름, 개수(선택)]
export const Segments = ({ label, options, value, onChange, className = '' }) => (
  <div role="group" aria-label={label} className={`flex rounded-full bg-soft p-1 ${className}`}>
    {options.map(([id, name, count]) => (
      <button
        key={id}
        aria-pressed={value === id}
        onClick={() => onChange(id)}
        className={`min-h-11 flex-1 rounded-full px-1 text-sm ${value === id ? 'bg-surface font-bold text-accent shadow-sm' : 'text-muted hover:text-ink'}`}
      >
        {name}{count !== undefined && <span className="font-normal tabular-nums"> {count}</span>}
      </button>
    ))}
  </div>
)

// 오늘의 성구에 쓴 노트라는 표시
export const DailyBadge = () => (
  <span className="flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-xs font-semibold text-accent">
    <Icon name="today" className="size-3.5" />오늘의 성구
  </span>
)

// 노트가 있다는 표시(오른쪽 위 접힌 모서리)
export const NoteCorner = () => (
  <span aria-hidden="true" className="absolute top-1 right-1 size-2 bg-current [clip-path:polygon(0_0,100%_0,100%_100%)]" />
)

export function Bar({ value, max, label }) {
  const pct = max ? (value / max) * 100 : 0
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2 overflow-hidden rounded-full bg-soft">
      <div className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none" style={{ width: `${pct}%` }} />
    </div>
  )
}

export const percent = (value, max) => {
  const p = (value / max) * 100
  return p > 0 && p < 1 ? p.toFixed(1) : Math.floor(p)
}

// 아이폰은 날짜 칸의 여백을 너비에 더해 밖으로 밀려나므로, 테두리와 여백은 바깥 상자에 둡니다.
export function DateField({ className = '', ...props }) {
  return (
    <span className={`field date-field ${className}`}>
      <input type="date" {...props} />
    </span>
  )
}
