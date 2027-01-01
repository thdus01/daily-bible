// 기기의 기록을 DB와 맞춥니다. 기기 기록이 먼저이고, 연결이 안 되면 다음에 이어서 보냅니다.
//
// 기록을 작은 항목으로 나눠 바뀐 것만 주고받습니다.
//   read|장 = 읽은 날짜,  log|날짜|장 = 그날 읽은 순서,  note|id = 노트,  set|이름 = 설정
// shadow는 마지막으로 맞췄을 때의 항목들이고, 지금 기록과 비교해 무엇이 바뀌었는지 알아냅니다.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(26)), (b) => ALPHABET[b % 32]).join('')
export const showKey = (key) => key.match(/.{1,5}/g).join('-')
// 헷갈리기 쉬운 글자(O, I, L)는 숫자로 보고, 틀린 모양이면 null을 돌려줍니다.
export const readKey = (text) => {
  const key = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  return /^[0-9A-HJKMNP-TV-Z]{26}$/.test(key) ? key : null
}

export function flatten(data) {
  const out = { 'set|round': data.round, 'set|startDate': data.settings.startDate }
  for (const [k, v] of Object.entries(data.read)) out[`read|${k}`] = v
  for (const [date, keys] of Object.entries(data.log)) keys.forEach((k, i) => { out[`log|${date}|${k}`] ??= i })
  for (const { id, ...note } of data.notes) out[`note|${id}`] = note
  return out
}

export function unflatten(items) {
  const data = { read: {}, log: {}, notes: [], settings: {} }
  const order = {}
  for (const [id, value] of Object.entries(items)) {
    if (value === null) continue
    const [kind, a, b] = id.split('|')
    if (kind === 'read') data.read[a] = value
    else if (kind === 'log') (order[a] ??= []).push([value, b])
    else if (kind === 'note') data.notes.push({ ...value, id: a })
    else if (a === 'round') data.round = value
    else data.settings[a] = value
  }
  for (const [date, list] of Object.entries(order)) data.log[date] = list.sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1)).map((x) => x[1])
  data.notes.sort((x, y) => (x.id < y.id ? 1 : -1))
  return data
}

// DB는 항목 안의 순서를 바꿔 돌려주므로 순서와 상관없이 비교합니다.
const stable = (v) => JSON.stringify(v && typeof v === 'object' ? Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)) : v)
const same = (a, b) => a === b || stable(a) === stable(b)

export function changesOf(before, after) {
  const out = {}
  for (const k of Object.keys(after)) if (!(k in before) || !same(before[k], after[k])) out[k] = after[k]
  for (const k of Object.keys(before)) if (!(k in after)) out[k] = null
  return out
}

const patch = (items, changes) => Object.fromEntries(Object.entries({ ...items, ...changes }).filter(([, v]) => v !== null))
const isEmpty = (o) => !Object.keys(o).length
const isRecord = (id) => !id.startsWith('set|')

// 처음 연결할 때: 양쪽의 기록을 합칩니다. 겹치면 DB 쪽을 씁니다.
export function join(local, server) {
  if (isEmpty(server)) return local
  const sameRound = local['set|round'] === server['set|round']
  const own = Object.entries(local).filter(([id]) => isRecord(id) && (sameRound || !id.startsWith('read|')))
  return { ...Object.fromEntries(own), ...server }
}

export function makeRpc(url, apikey) {
  return async (args) => {
    const response = await fetch(`${url}/rest/v1/rpc/bible_sync`, {
      method: 'POST',
      headers: { apikey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout?.(20000),
    })
    if (response.ok) return response.json()
    const body = await response.json().catch(() => ({}))
    throw Object.assign(new Error(body.message || `HTTP ${response.status}`), { answered: true })
  }
}

// read(): 지금 기록,  write(data): 기록을 바로 저장하고 화면에 반영,  meta: { key, since, shadow }를 읽고 쓰는 곳
export async function syncOnce({ rpc, read, write, meta, beforeJoin }) {
  const m = meta.get()
  if (!m?.key) return
  const start = flatten(read())
  let { shadow, since } = m

  // 맞춘 적이 없거나, 맞춘 기록은 있는데 기기 기록이 통째로 비었으면 DB에서 먼저 받아 합칩니다.
  // (빈 기록을 "모두 삭제"로 여겨 DB까지 지우지 않기 위해서입니다.)
  const wiped = shadow && !Object.keys(start).some(isRecord) && Object.keys(shadow).filter(isRecord).length > 5
  if (!shadow || wiped) {
    const res = await rpc({ p_key: m.key, p_since: 0, p_changes: {}, p_create: !!m.create })
    shadow = patch({}, res.items)
    since = res.rev
    await beforeJoin?.()
    write(unflatten(join(flatten(read()), shadow)))
    meta.set({ key: m.key, shadow, since })
  }

  const sent = flatten(read())
  const changes = changesOf(shadow, sent)
  const res = await rpc({ p_key: m.key, p_since: since, p_changes: changes, p_create: false })
  const server = patch(patch(shadow, changes), res.items)
  // 주고받는 동안 이 기기에서 더 바꾼 것은 그 위에 얹고, 다음 차례에 보냅니다.
  const now = flatten(read())
  const next = patch(server, changesOf(sent, now))
  if (!isEmpty(changesOf(now, next))) write(unflatten(next))
  meta.set({ key: m.key, shadow: server, since: res.rev })
}
