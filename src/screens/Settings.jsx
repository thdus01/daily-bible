import { useState } from 'react'
import Copies from './Copies.jsx'
import Database from './Database.jsx'
import { ask } from '../Confirm.jsx'
import { fullDate, isDate } from '../lib/dates.js'
import { countChapters } from '../lib/bible.js'
import { endDate, SCHEDULE } from '../lib/schedule.js'
import { IS_CLOUD, normalize, startNewRound } from '../lib/store.js'
import { getTheme, setTheme, THEMES } from '../lib/theme.js'
import { DateField, Segments } from '../ui.jsx'
import { canShare, download, lastBackup, share } from '../lib/backup.js'
import { keepBefore } from '../lib/vault.js'

export default function Settings({ data, setData, today, sync }) {
  const [message, setMessage] = useState('')
  const [theme, pickTheme] = useState(getTheme)
  const { startDate } = data.settings

  const save = async (send) => {
    try {
      if ((await send(data, today)) !== false) setMessage(send === share ? '백업 파일을 보냈습니다.' : '백업 파일을 내려받았습니다.')
    } catch {
      setMessage('백업 파일을 만들지 못했습니다.')
    }
  }

  const restore = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const raw = JSON.parse(await file.text())
      if (!raw?.read || !raw?.log || !Array.isArray(raw?.notes)) throw new Error()
      const next = normalize(raw)
      const summary = `읽은 장 ${countChapters(Object.keys(next.read))}개, 노트 ${next.notes.length}개`
      if (!(await ask(`백업(${summary})으로 바꿀까요? 지금 기록은 모두 백업 내용으로 대체됩니다.`, '바꾸기'))) return
      if (!IS_CLOUD) await keepBefore(data).catch(() => {})
      setData(next)
      setMessage(`백업을 불러왔습니다. ${summary}`)
    } catch {
      setMessage('이 파일은 불러올 수 없습니다. 이 앱에서 내려받은 백업 파일인지 확인해 주세요.')
    }
  }

  return (
    <>
      <h1 className="title">설정</h1>

      <section className="card mt-5 p-5">
        <h2 className="font-bold">읽기 계획</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          1년 계획표에 따라 창세기부터 요한 계시록까지 {SCHEDULE.length}일 동안 읽습니다.
        </p>
        <label className="mt-4 block max-w-60">
          <span className="label">시작일</span>
          <DateField
            required
            value={startDate}
            onChange={(e) => {
              const value = e.target.value
              if (isDate(value)) setData((d) => ({ ...d, settings: { ...d.settings, startDate: value } }))
            }}
          />
        </label>
        <p className="mt-3 text-sm text-muted">{fullDate(endDate(startDate))}에 마칩니다. 시작일을 바꿔도 읽은 기록은 그대로입니다.</p>
      </section>

      {!IS_CLOUD && (
        <section className="card mt-4 p-5">
          <h2 className="font-bold">화면 모드</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">“기기 설정”을 고르면 휴대폰이나 PC의 다크 모드를 따라갑니다. 이 기기에만 적용됩니다.</p>
          <Segments
            label="화면 모드"
            className="mt-4"
            options={THEMES}
            value={theme}
            onChange={(id) => {
              setTheme(id)
              pickTheme(id)
            }}
          />
        </section>
      )}

      {sync && <Database sync={sync} />}

      <section className="card mt-4 p-5">
        <h2 className="font-bold">백업</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {IS_CLOUD
            ? '기록은 Claude 계정에 저장되어 휴대폰과 PC에서 함께 보입니다. PC 앱의 백업 파일을 여기서 불러올 수 있습니다.'
            : '동기화 키를 잃어버리거나 DB에 문제가 생겨도 되살릴 수 있도록, 2주에 한 번은 메일이나 드라이브에 백업 파일을 보관해 두세요.'}
        </p>
        {!IS_CLOUD && <p className="mt-2 text-sm font-semibold">{lastBackup() ? `마지막 백업: ${fullDate(lastBackup())}` : '아직 백업한 적이 없습니다.'}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {canShare() && <button className="btn-primary" onClick={() => save(share)}>백업 보내기</button>}
          <button className={canShare() ? 'btn' : 'btn-primary'} onClick={() => save(download)}>백업 내려받기</button>
          <label className="btn cursor-pointer focus-within:outline-2 focus-within:outline-accent">
            백업 불러오기
            <input type="file" accept=".json,.txt,application/json,text/plain" className="sr-only" onChange={restore} />
          </label>
        </div>
        <p role="status" className="mt-3 text-sm empty:hidden">{message}</p>
      </section>

      {!IS_CLOUD && <Copies data={data} setData={setData} />}

      <section className="card mt-4 p-5">
        <h2 className="font-bold">새 통독 시작</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">읽기 체크를 비우고, 오늘을 시작일로 계획표를 처음부터 다시 읽습니다. 날짜별 기록과 노트는 남습니다.</p>
        <button
          className="btn mt-4"
          disabled={!Object.keys(data.read).length}
          onClick={async () => {
            if (await ask(`${data.round + 1}번째 통독을 시작할까요?\n\n지금까지 읽은 ${countChapters(Object.keys(data.read)).toLocaleString()}장의 체크가 모두 비워지고, 시작일이 오늘로 바뀝니다. 날짜별 기록과 노트는 남습니다.`, '시작하기')) {
              setData((d) => startNewRound(d, today))
              setMessage('')
            }
          }}
        >
          {data.round + 1}번째 통독 시작
        </button>
      </section>

      <p className="mt-6 text-center text-sm text-muted">매일 성경읽기 버전 {__APP_VERSION__}</p>
    </>
  )
}
