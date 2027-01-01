// 책 이름: jw.org 신세계역 한국어판 기준
const RAW = `창세기 50|출애굽기 40|레위기 27|민수기 36|신명기 34|여호수아 24|사사기 21|룻기 4|사무엘상 31|사무엘하 24|열왕기상 22|열왕기하 25|역대기상 29|역대기하 36|에스라 10|느헤미야 13|에스더 10|욥기 42|시편 150|잠언 31|전도서 12|솔로몬의 노래 8|이사야 66|예레미야 52|예레미야 애가 5|에스겔 48|다니엘 12|호세아 14|요엘 3|아모스 9|오바댜 1|요나 4|미가 7|나훔 3|하박국 3|스바냐 3|학개 2|스가랴 14|말라기 4|마태복음 28|마가복음 16|누가복음 24|요한복음 21|사도행전 28|로마서 16|고린도 전서 16|고린도 후서 13|갈라디아서 6|에베소서 6|빌립보서 4|골로새서 4|데살로니가 전서 5|데살로니가 후서 3|디모데 전서 6|디모데 후서 4|디도서 3|빌레몬서 1|히브리서 13|야고보서 5|베드로 전서 5|베드로 후서 3|요한 1서 5|요한 2서 1|요한 3서 1|유다서 1|요한 계시록 22`

const ABBR = '창 출 레 민 신 수 삿 룻 삼상 삼하 왕상 왕하 대상 대하 라 느 더 욥 시 잠 전 아 사 렘 애 겔 단 호 욜 암 옵 욘 미 나 합 습 학 슥 말 마 막 눅 요 행 롬 고전 고후 갈 엡 빌 골 살전 살후 딤전 딤후 딛 몬 히 약 벧전 벧후 요1 요2 요3 유 계'.split(' ')

export const BOOKS = RAW.split('|').map((s, i) => {
  const cut = s.lastIndexOf(' ')
  return { id: i + 1, name: s.slice(0, cut), abbr: ABBR[i], chapters: Number(s.slice(cut + 1)) }
})

export const SECTIONS = [
  { name: '히브리어-아람어 성경', books: BOOKS.slice(0, 39) },
  { name: '그리스도인 그리스어 성경', books: BOOKS.slice(39) },
]

export const TOTAL = BOOKS.reduce((n, b) => n + b.chapters, 0)

export const keyOf = (book, chapter) => `${book}-${chapter}`
export const parseKey = (key) => key.split('-').map((n) => parseInt(n, 10))

// 시편 119:1-63. 계획표에서 119편을 이틀에 나누어 읽을 때 첫날 분량입니다.
// 장 수를 셀 때는 넣지 않고, 나머지(64-176절)를 읽으면 119편을 읽은 것으로 셉니다.
export const HALF_KEY = '19-119a'
export const PSALM_119 = '19-119'
export const countChapters = (keys) => keys.filter((k) => k !== HALF_KEY).length
export const bookOf = (id) => BOOKS[id - 1]
export const unitOf = (id) => (id === 19 ? '편' : '장')
export const labelOf = (id, chapter, to) => `${bookOf(id).name} ${chapter}${to ? `~${to}` : ''}${unitOf(id)}`
// 노트에 담긴 모든 장. chapterTo는 여러 장을 고른 노트에만 있습니다.
export const chaptersOf = (n) => Array.from({ length: (n.chapterTo || n.chapter) - n.chapter + 1 }, (_, i) => n.chapter + i)

export const ALL_KEYS = BOOKS.flatMap((b) =>
  Array.from({ length: b.chapters }, (_, i) => keyOf(b.id, i + 1)),
)
const KEY_SET = new Set(ALL_KEYS)
export const isKey = (key) => KEY_SET.has(key) || key === HALF_KEY

export function jwUrlOf(key) {
  const base = 'https://www.jw.org/finder?wtlocale=KO&pub=nwtsty&bible='
  if (key === HALF_KEY) return `${base}19119001-19119063`
  if (key === PSALM_119) return `${base}19119064-19119176`
  return jwUrl(...parseKey(key))
}

export function jwUrl(book, chapter) {
  const code = String(book).padStart(2, '0') + String(chapter).padStart(3, '0') + '000'
  return `https://www.jw.org/finder?wtlocale=KO&pub=nwtsty&bible=${code}`
}
