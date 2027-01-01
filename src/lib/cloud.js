import { normalize } from './store.js'

// 휴대폰용 페이지(claude.ai)에서 쓰는 저장소입니다.
// 바뀐 부분만 보내므로 휴대폰과 PC에서 번갈아 써도 서로 덮어쓰지 않습니다.
// patch 모양: { state: { read, log, settings, round }, notes: { id: 노트 | null } }, null은 삭제

const PENDING_KEY = 'bible-reading-pending-v1'
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const isEmpty = (p) => !p.state && !p.notes

function diffMap(before, after) {
  const out = {}
  for (const k of Object.keys(after)) if (!same(before[k], after[k])) out[k] = after[k]
  for (const k of Object.keys(before)) if (!(k in after)) out[k] = null
  return Object.keys(out).length ? out : null
}

const byId = (notes) => Object.fromEntries(notes.map((n) => [n.id, n]))

export function diff(before, after) {
  const state = {}
  for (const k of ['read', 'log', 'settings']) {
    const d = diffMap(before[k], after[k])
    if (d) state[k] = d
  }
  if (before.round !== after.round) state.round = after.round
  const notes = diffMap(byId(before.notes), byId(after.notes))
  return { ...(Object.keys(state).length && { state }), ...(notes && { notes }) }
}

export function merge(a, b) {
  const out = {}
  if (a.state || b.state) {
    out.state = { ...a.state, ...b.state }
    for (const k of ['read', 'log', 'settings']) {
      if (a.state?.[k] || b.state?.[k]) out.state[k] = { ...a.state?.[k], ...b.state?.[k] }
    }
  }
  if (a.notes || b.notes) out.notes = { ...a.notes, ...b.notes }
  return out
}

export function apply(data, patch) {
  const s = patch.state || {}
  const notes = Object.values({ ...byId(data.notes), ...patch.notes }).filter(Boolean)
  return normalize({
    ...data,
    ...s,
    read: { ...data.read, ...s.read },
    log: { ...data.log, ...s.log },
    settings: { ...data.settings, ...s.settings },
    notes: notes.sort((a, b) => (a.id < b.id ? 1 : -1)),
  })
}

const dropNulls = (state) =>
  Object.fromEntries(
    Object.entries(state).map(([k, v]) => [
      k,
      v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null)) : v,
    ]),
  )

function loadPending() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY)) || {}
  } catch {
    return {}
  }
}

export function connect(db, uid, { onData, onSaveFailed, onError, retryMs = 5000 }) {
  const stateDoc = db.doc(`data/users/${uid}/state`)
  const notesCol = stateDoc.collection('notes')
  let state
  let notes
  let exists = false
  let view = null
  let pending = loadPending()
  let inflight = {}
  let busy = false
  let stopped = false
  let timer

  const persist = () => {
    try {
      const all = merge(inflight, pending)
      if (isEmpty(all)) localStorage.removeItem(PENDING_KEY)
      else localStorage.setItem(PENDING_KEY, JSON.stringify(all))
    } catch { /* 저장소를 쓸 수 없으면 보관하지 않습니다 */ }
  }

  const render = () => {
    if (!state || !notes) return
    view = apply(apply(normalize({ ...state, notes }), inflight), pending)
    onData(view)
  }

  const flush = async () => {
    if (busy || stopped || !view || isEmpty(pending)) return
    clearTimeout(timer)
    busy = true
    inflight = pending
    pending = {}
    let ok = true
    try {
      if (inflight.state) {
        // set은 문서 전체를 바꾸므로, 다른 기기가 먼저 만들었는지 확인합니다.
        if (!exists) exists = (await stateDoc.get()).exists
        if (exists) await stateDoc.update(inflight.state)
        else await stateDoc.set(dropNulls(inflight.state))
        exists = true
        inflight = { notes: inflight.notes }
      }
      for (const [id, note] of Object.entries(inflight.notes || {})) {
        if (note) await notesCol.doc(id).set(note)
        else await notesCol.doc(id).delete()
        const { [id]: _, ...rest } = inflight.notes
        inflight = { notes: rest }
      }
      inflight = {}
    } catch (e) {
      ok = false
      pending = merge(inflight, pending)
      inflight = {}
      // 일시적인 오류만 다시 시도합니다. 그 밖에는 다음에 바꿀 때 다시 보냅니다.
      if (['unavailable', 'resource_exhausted'].includes(e?.code)) timer = setTimeout(flush, retryMs)
    }
    busy = false
    persist()
    if (stopped) return
    onSaveFailed(!ok)
    if (ok) flush()
  }

  const fail = (e) => !stopped && onError(e)
  const offState = stateDoc.onSnapshot((snap) => {
    // 확인되지 않은 "없음"은 빈 기록으로 취급하지 않습니다.
    if (!snap.exists && snap.metadata.fromCache) return
    exists = snap.exists
    state = snap.exists ? snap.data() : {}
    render()
    flush()
  }, fail)
  const offNotes = notesCol.onSnapshot((snap) => {
    if (snap.metadata.fromCache && snap.empty) return
    notes = snap.docs.map((d) => ({ ...d.data(), id: d.id }))
    render()
    flush()
  }, fail)

  return {
    change(updater) {
      if (!view) return
      const next = typeof updater === 'function' ? updater(view) : updater
      const patch = diff(view, next)
      if (isEmpty(patch)) return
      pending = merge(pending, patch)
      view = next
      onData(view)
      persist()
      flush()
    },
    stop() {
      stopped = true
      clearTimeout(timer)
      offState()
      offNotes()
    },
  }
}
