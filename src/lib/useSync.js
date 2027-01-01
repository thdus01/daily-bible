import { useEffect, useRef, useState } from 'react'
import { DB_KEY, DB_URL } from './db-config.js'
import { makeRpc, newKey, readKey, syncOnce } from './sync.js'
import { hasContent, keepBefore, recallKey, rememberKey } from './vault.js'

const META = 'bible-reading-sync-v1'
const EVERY = 60000
const WAIT = 1500

const rpc = makeRpc(DB_URL, DB_KEY)
const meta = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(META))
    } catch {
      return null
    }
  },
  set: (m) => localStorage.setItem(META, JSON.stringify(m)),
}
const locked = (job) => (navigator.locks ? navigator.locks.request('bible-reading-sync', job) : job())

const reasonOf = (e) => {
  if (!e?.answered) return 'offline'
  return ['unknown_key', 'vault_full', 'vaults_full'].find((c) => e.message.includes(c)) || 'error'
}

// 키를 만들고, 바뀔 때마다 그리고 앱을 다시 볼 때마다 DB와 맞춥니다.
export function useSync(enabled, data, { read, write }) {
  const on = enabled && !!DB_URL && !!DB_KEY
  const [state, setState] = useState({ status: 'waiting', key: null, at: null })
  const io = useRef(null)
  io.current = { data, read, write }
  const ready = on && !!data

  const run = useRef(null)
  run.current ??= () =>
    locked(async () => {
      let m = meta.get()
      if (!m?.key) {
        const known = await recallKey().catch(() => null)
        if (!known && !hasContent(io.current.data)) return
        m = { key: known || newKey(), create: true }
        meta.set(m)
      }
      await rememberKey(m.key).catch(() => {})
      setState((s) => ({ ...s, key: m.key, status: s.status === 'ok' ? 'ok' : 'syncing' }))
      await syncOnce({ rpc, read: io.current.read, write: io.current.write, meta, beforeJoin: () => keepBefore(io.current.read()).catch(() => {}) })
      setState({ key: m.key, status: 'ok', at: Date.now() })
    }).catch((e) => setState((s) => ({ ...s, status: reasonOf(e) })))

  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(run.current, WAIT)
    return () => clearTimeout(timer)
  }, [ready, data])

  useEffect(() => {
    if (!ready) return
    const go = () => run.current()
    const timer = setInterval(() => document.visibilityState === 'visible' && go(), EVERY)
    // 화면을 떠날 때는 남은 것을 바로 보내고, 돌아오면 다른 기기의 변경을 받습니다.
    document.addEventListener('visibilitychange', go)
    window.addEventListener('online', go)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', go)
      window.removeEventListener('online', go)
    }
  }, [ready])

  // 다른 기기의 키로 바꿉니다. 이 기기의 기록은 그쪽 기록과 합쳐집니다.
  const useKey = async (text) => {
    const key = readKey(text)
    if (!key) return 'bad'
    if (key === meta.get()?.key) return 'same'
    try {
      await rpc({ p_key: key, p_since: 0, p_changes: {}, p_create: false })
      await locked(async () => {
        meta.set({ key })
        await rememberKey(key).catch(() => {})
      })
    } catch (e) {
      return reasonOf(e)
    }
    await run.current()
    return 'ok'
  }

  return on ? { ...state, syncNow: run.current, useKey } : null
}
