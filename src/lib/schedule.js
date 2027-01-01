import { bookOf, parseKey, keyOf, HALF_KEY, unitOf } from './bible.js'
import { addDays } from './dates.js'

// 「성경 읽기 계획표」(1년)의 순서 그대로입니다. 한 칸이 하루 분량입니다.
// "책번호 장범위 장범위 ..." / 여러 책을 하루에 읽는 날은 "+"로 잇습니다.
// 범위 뒤의 r은 빨간 마름모, b는 파란 동그라미 표시입니다.
const TABLE = `
1 1-3 4-7 8-11 12-15r 16-18r 19-22r 23-24r 25-27r 28-30r 31-32r 33-34r 35-37r 38-40r 41-42r 43-45r 46-48r 49-50r
2 1-4r 5-7r 8-10r 11-13r 14-15r 16-18r 19-21r 22-25 26-28 29-30 31-33r 34-35r 36-38 39-40
3 1-4 5-7 8-10 11-13 14-15 16-18 19-21 22-23 24-25 26-27
4 1-3 4-6 7-9 10-12r 13-15r 16-18r 19-21r 22-24r 25-27r 28-30 31-32r 33-36r
5 1-2 3-4r 5-7 8-10 11-13 14-16 17-19r 20-22 23-26 27-28 29-31r 32r 33-34r
6 1-4r 5-7r 8-9r 10-12r 13-15r 16-18r 19-21r 22-24r
7 1-2r 3-5r 6-7r 8-9r 10-11r 12-13r 14-16r 17-19r 20-21r
8 1-4r
9 1-2r 3-6r 7-9r 10-12r 13-14r 15-16r 17-18r 19-21r 22-24r 25-27r 28-31r
10 1-2r 3-5r 6-8r 9-12r 13-14r 15-16r 17-18r 19-20r 21-22r 23-24r
11 1-2r 3-5r 6-7r 8r 9-10r 11-12r 13-14r 15-17r 18-19r 20-21r 22r
12 1-3r 4-5r 6-8r 9-10r 11-13r 14-15r 16-17r 18-19r 20-22r 23-25r
13 1-2 3-5 6-7 8-10 11-12 13-15 16-17 18-20 21-23 24-26 27-29
14 1-3 4-6 7-9 10-14 15-18 19-22 23-25 26-28 29-30 31-33 34-36
15 1-3r 4-7r 8-10r
16 1-3r 4-6r 7-8r 9-10r 11-13r
17 1-4r 5-10r
18 1-5 6-9 10-14 15-18 19-20 21-24 25-29 30-31 32-34 35-38 39-42
19 1-8 9-16 17-19 20-25 26-31 32-35 36-38 39-42 43-47 48-52 53-58 59-64 65-68 69-72 73-77 78-79 80-86 87-90 91-96 97-103 104-105 106-108 109-115 116-119:63 119:64-176 120-129 130-138 139-144 145-150
20 1-4 5-8 9-12 13-16 17-19 20-22 23-27 28-31
21 1-4 5-8 9-12
22 1-8
23 1-4 5-7 8-10 11-14 15-19 20-24 25-28 29-31 32-35 36-37 38-40 41-43 44-47 48-50 51-55 56-58 59-62 63-66
24 1-3 4-5 6-7 8-10 11-13 14-16 17-20 21-23 24-26 27-29 30-31 32-33 34-36 37-39 40-42 43-44 45-48 49-50 51-52
25 1-2 3-5
26 1-3 4-6 7-9 10-12 13-15 16 17-18 19-21 22-23 24-26 27-28 29-31 32-33 34-36 37-38 39-40 41-43 44-45 46-48
27 1-2 3-4 5-7 8-10 11-12
28 1-7 8-14
29 1-3
30 1-5 6-9
31 1 + 32 1-4
33 1-7
34 1-3 + 35 1-3
36 1-3 + 37 1-2
38 1-7 8-11 12-14
39 1-4
40 1-4 5-7 8-10 11-13 14-17 18-20 21-23 24-25 26 27-28
41 1-3b 4-5b 6-8b 9-10b 11-13b 14-16b
42 1-2 3-5 6-7 8-9 10-11 12-13 14-17 18-19 20-22 23-24
43 1-3 4-5 6-7 8-9 10-12 13-15 16-18 19-21
44 1-3b 4-6b 7-8b 9-11b 12-14b 15-16b 17-19b 20-21b 22-23b 24-26b 27-28b
45 1-3 4-7 8-11 12-16
46 1-6 7-10 11-14 15-16
47 1-6 7-10 11-13
48 1-6
49 1-6
50 1-4
51 1-4
52 1-5
53 1-3
54 1-6
55 1-4
56 1-3 + 57 1
58 1-6 7-10 11-13
59 1-5
60 1-5
61 1-3
62 1-5
63 1 + 64 1 + 65 1
66 1-4 5-9 10-14 15-18 19-22`

const makePart = (book, range) => {
  // 시편 119편은 이틀에 나누어 읽습니다.
  if (range === '116-119:63') {
    return { book, range, keys: ['19-116', '19-117', '19-118', HALF_KEY] }
  }
  if (range === '119:64-176') return { book, range, keys: ['19-119'] }
  const [from, to = from] = range.split('-').map(Number)
  return { book, range, keys: Array.from({ length: to - from + 1 }, (_, i) => keyOf(book, from + i)) }
}

const makeDay = (parts, mark = null) => ({ parts, mark, keys: parts.flatMap((p) => p.keys) })

export const MARKS = {
  red: { name: '빨간 마름모', about: '하느님께서 이스라엘 사람들을 대하신 역사' },
  blue: { name: '파란 동그라미', about: '그리스도인 회중의 발전 과정' },
}
const MARK_CODE = { r: 'red', b: 'blue' }

export const SCHEDULE = TABLE.trim().split('\n').flatMap((line) => {
  if (line.includes('+')) {
    return [makeDay(line.split('+').map((s) => {
      const [book, range] = s.trim().split(' ')
      return makePart(Number(book), range)
    }))]
  }
  const [book, ...ranges] = line.split(' ')
  return ranges.map((r) => makeDay([makePart(Number(book), r.replace(/[rb]$/, ''))], MARK_CODE[r.at(-1)]))
})

const serial = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86400000
}
export const indexOn = (startDate, date) => serial(date) - serial(startDate)
export const dateOf = (startDate, index) => addDays(startDate, index)
export const endDate = (startDate) => dateOf(startDate, SCHEDULE.length - 1)

export const dayTitle = (day) =>
  day.parts
    .map((p) => `${bookOf(p.book).name} ${p.range}${p.range.includes(':') ? '' : unitOf(p.book)}`)
    .join(', ')
export const dayShort = (day) =>
  day.parts.map((p) => [bookOf(p.book).abbr, p.range])

// 계획표에 표시할 이름. 시편 119편은 절 범위까지 보여 줍니다.
export const itemLabel = (key) => {
  if (key === HALF_KEY) return '시편 119:1-63'
  if (key === '19-119') return '시편 119:64-176'
  const [b, c] = parseKey(key)
  return `${bookOf(b).name} ${c}${unitOf(b)}`
}

export const unreadOf = (data, day) => day.keys.filter((k) => !data.read[k])
