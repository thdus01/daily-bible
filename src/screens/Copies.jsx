import { useEffect, useState } from 'react'
import { ask } from '../Confirm.jsx'
import { countChapters } from '../lib/bible.js'
import { longDate, toISO } from '../lib/dates.js'
import { normalize } from '../lib/store.js'
import { copies, keepBefore } from '../lib/vault.js'

const SHOWN = 4
const summary = (d) => `읽은 장 ${countChapters(Object.keys(d.read)).toLocaleString()}개, 노트 ${d.notes.length}개`

// 자동으로 보관한 사본 목록
export default function Copies({ data, setData }) {
  const [list, setList] = useState(null)
  const [failed, setFailed] = useState(false)
  const [safe, setSafe] = useState(null)
  const [all, setAll] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let live = true
    // 방금 바꾼 내용의 사본이 저장된 뒤에 읽습니다.
    const timer = setTimeout(() => copies().then((c) => live && setList(c), () => live && setFailed(true)), 50)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [data])
  useEffect(() => {
    navigator.storage?.persisted?.().then(setSafe, () => {})
  }, [])

  const name = (c) => {
    const date = longDate(toISO(new Date(c.at)))
    if (c.id.startsWith('day:')) return date
    return `${date} ${new Date(c.at).toLocaleTimeString('ko', { hour: 'numeric', minute: '2-digit' })}, 바뀌기 직전`
  }
  const restore = async (c) => {
    const next = normalize(c.data)
    if (!(await ask(`${name(c)} 기록(${summary(next)})으로 되돌릴까요? 지금 기록도 보관해 두므로 다시 돌아올 수 있습니다.`, '되돌리기'))) return
    try {
      await keepBefore(data)
    } catch {
      setMessage('지금 기록을 보관하지 못해 되돌리지 않았습니다. 백업 파일을 먼저 받아 주세요.')
      return
    }
    setData(next)
    setMessage(`되돌렸습니다. ${summary(next)}`)
  }

  return (
    <section className="card mt-4 p-5">
      <h2 className="font-bold">자동 보관</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        바꿀 때마다 이 기기의 두 곳에 저장합니다. 최근 30일의 기록과, 노트를 지우는 등 크게 바뀌기 직전의 기록을 되돌릴 수 있습니다.
      </p>
      {safe !== null && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {safe
            ? '저장 공간이 부족해도 브라우저가 기록을 지우지 않도록 보호되어 있습니다.'
            : '저장 공간이 부족하면 브라우저가 기록을 지울 수 있습니다. 홈 화면에 설치해서 쓰면 더 안전합니다.'}
        </p>
      )}
      <p role="status" className="mt-3 text-sm font-semibold empty:hidden">{message}</p>
      {failed && <p role="alert" className="mt-3 text-sm text-danger">이 브라우저에서는 자동 보관을 쓸 수 없습니다. 백업 파일을 꼭 받아 두세요.</p>}
      {list?.length === 0 && <p className="mt-3 text-sm text-muted">아직 보관한 기록이 없습니다.</p>}
      {list?.length > 0 && (
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {(all ? list : list.slice(0, SHOWN)).map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{name(c)}</p>
                <p className="text-sm text-muted">{summary(c.data)}</p>
              </div>
              <button className="btn shrink-0" aria-label={`${name(c)} 기록으로 되돌리기`} onClick={() => restore(c)}>되돌리기</button>
            </li>
          ))}
        </ul>
      )}
      {list?.length > SHOWN && <button className="btn mt-2 w-full" onClick={() => setAll(!all)}>{all ? '접기' : `${list.length - SHOWN}개 더 보기`}</button>}
    </section>
  )
}
