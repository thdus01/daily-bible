import { toISO } from './dates.js'

// 기록의 사본을 본 저장소(localStorage)와 다른 곳(IndexedDB)에 따로 보관합니다.
//   latest       가장 최근 상태. 본 저장소가 지워지거나 깨지면 여기서 되살립니다.
//   day:날짜     그날의 마지막 상태
//   before:시각  크게 줄어들거나 통째로 바뀌기 직전의 상태
const DAYS = 30
const BEFORES = 10

const result = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

let opening
const open = () => {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('bible-reading-vault', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('copies', { keyPath: 'id' })
    request.onsuccess = () => {
      request.result.onclose = () => { opening = null }
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  }).catch((e) => {
    opening = null
    throw e
  })
  return opening
}

// 차례대로 쓰고, 실제로 저장이 끝난 뒤에 완료됩니다.
let queue = Promise.resolve()
const write = (copies) => {
  const job = queue.then(async () => {
    const tx = (await open()).transaction('copies', 'readwrite')
    const done = new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
    const store = tx.objectStore('copies')
    copies.forEach((c) => store.put(c))
    const ids = await result(store.getAllKeys())
    for (const [prefix, keep] of [['day:', DAYS], ['before:', BEFORES]]) {
      ids.filter((id) => id.startsWith(prefix)).sort().slice(0, -keep).forEach((id) => store.delete(id))
    }
    await done
  })
  queue = job.catch(() => {})
  return job
}

export const hasContent = (d) => d.notes.length > 0 || Object.keys(d.read).length > 0 || Object.keys(d.log).length > 0

export function keep(data) {
  const at = Date.now()
  return write([{ id: 'latest', at, data }, ...(hasContent(data) ? [{ id: `day:${toISO(new Date(at))}`, at, data }] : [])])
}

export function keepBefore(data) {
  if (!hasContent(data)) return Promise.resolve()
  const at = Date.now()
  return write([{ id: `before:${at}`, at, data }])
}

// DB의 동기화 키도 함께 보관해, 본 저장소가 지워져도 같은 기록에 다시 연결합니다.
let remembered = null
export async function rememberKey(key) {
  if (remembered === key) return
  await write([{ id: 'sync', key }])
  remembered = key
}
export async function recallKey() {
  return (await result((await open()).transaction('copies').objectStore('copies').get('sync')))?.key || null
}

export async function latest() {
  return result((await open()).transaction('copies').objectStore('copies').get('latest'))
}

export async function copies() {
  await queue
  const all = await result((await open()).transaction('copies').objectStore('copies').getAll())
  return all.filter((c) => c.id.startsWith('day:') || c.id.startsWith('before:')).sort((a, b) => b.at - a.at)
}

const sizeOf = (note) => Object.values(note).join('').length

// 되살리고 싶을 만한 것이 사라지는 변화인지
export function isLoss(before, after) {
  if (before.round !== after.round) return true
  const notes = new Map(after.notes.map((n) => [n.id, n]))
  if (before.notes.some((n) => !notes.has(n.id) || sizeOf(notes.get(n.id)) < sizeOf(n) - 30)) return true
  return Object.keys(before.read).filter((k) => !after.read[k]).length > 5
}
