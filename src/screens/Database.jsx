import { useState } from 'react'
import { ask } from '../Confirm.jsx'
import { showKey } from '../lib/sync.js'

const STATUS = {
  waiting: '기록을 시작하면 DB에도 자동으로 저장합니다.',
  syncing: 'DB와 맞추는 중입니다.',
  offline: 'DB에 연결하지 못했습니다. 기록은 이 기기에 저장되어 있고, 연결되면 자동으로 올립니다.',
  error: 'DB에 저장하지 못했습니다. 기록은 이 기기에 저장되어 있습니다.',
  unknown_key: '이 기기의 키로 된 기록을 DB에서 찾지 못했습니다. 기록은 이 기기에 저장되어 있습니다.',
  vault_full: 'DB에 둘 수 있는 용량을 넘었습니다. 기록은 이 기기에 저장되어 있습니다.',
  vaults_full: 'DB에 새 기록을 만들 자리가 없습니다. 기록은 이 기기에 저장되어 있습니다.',
}
const RESULT = {
  ok: '연결했습니다. 두 기기의 기록을 합쳤습니다.',
  same: '이 기기에서 이미 쓰고 있는 키입니다.',
  bad: '키 모양이 맞지 않습니다. 영문과 숫자 26자리를 모두 넣어 주세요.',
  unknown_key: '이 키로 된 기록이 없습니다. 빠지거나 틀린 글자가 없는지 확인해 주세요.',
  offline: 'DB에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.',
}

// 로그인 없이 쓰는 DB 저장 상태와 동기화 키
export default function Database({ sync }) {
  const [shown, setShown] = useState(false)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const { key, status, at } = sync

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(showKey(key))
      setMessage('키를 복사했습니다. 메모장처럼 나만 보는 곳에 붙여 두세요.')
    } catch {
      setShown(true)
      setMessage('복사하지 못했습니다. 보이는 키를 직접 적어 두세요.')
    }
  }
  const connect = async (e) => {
    e.preventDefault()
    if (!(await ask('이 키의 기록과 이 기기의 기록을 합칠까요? 합치기 전 기록은 자동 보관에 남습니다.', '합치기'))) return
    setBusy(true)
    const result = await sync.useKey(text)
    setBusy(false)
    setMessage(RESULT[result] || STATUS.error)
    if (result === 'ok') {
      setAdding(false)
      setText('')
    }
  }

  return (
    <section className="card mt-4 p-5">
      <h2 className="font-bold">DB 저장</h2>
      <p role="status" className={`mt-1 text-sm leading-relaxed ${status === 'ok' || status === 'waiting' || status === 'syncing' ? 'text-muted' : 'text-danger'}`}>
        {status === 'ok' ? `DB에 저장되어 있습니다. 마지막 확인 ${new Date(at).toLocaleTimeString('ko', { hour: 'numeric', minute: '2-digit' })}` : STATUS[status]}
      </p>
      {key && (
        <div className="mt-4 rounded-xl bg-soft p-4">
          <p className="text-sm font-semibold">동기화 키</p>
          <p className="mt-1 font-mono leading-relaxed">{shown ? showKey(key) : '••••• ••••• ••••• ••••• ••••• •'}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">새 기기에서 기록을 불러올 때 필요합니다. 이 키를 아는 사람은 기록을 볼 수 있으니 남에게 보여 주지 마세요.</p>
          <div className="mt-3 flex gap-2">
            <button className="btn-primary" onClick={copy}>동기화 키 복사</button>
            <button className="btn" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? '가리기' : '보기'}</button>
          </div>
        </div>
      )}
      {adding ? (
        <form className="mt-4" onSubmit={connect}>
          <label>
            <span className="label">다른 기기의 동기화 키</span>
            <input className="field font-mono" autoComplete="off" autoCapitalize="characters" spellCheck="false" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="mt-3 flex gap-2">
            <button className="btn-primary" disabled={busy || !text.trim()}>{busy ? '불러오는 중' : '불러오기'}</button>
            <button type="button" className="btn" onClick={() => setAdding(false)}>취소</button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn" onClick={() => { setAdding(true); setMessage('') }}>다른 기기 기록 불러오기</button>
          {key && status !== 'ok' && status !== 'syncing' && <button className="btn" onClick={sync.syncNow}>다시 시도</button>}
        </div>
      )}
      <p role="status" className="mt-3 text-sm font-semibold empty:hidden">{message}</p>
    </section>
  )
}
